# MXC001: Decision caption says the opposite of its expression
#
# A decision's caption is the question its expression answers, so the true branch reads as "yes". A decision captioned
# "Role Guest exists?" over the expression $UserRole_Guest = empty takes its true branch when the role does NOT exist:
# whoever reads the canvas follows the wrong branch.
#
# Reported, for decisions with an expression in microflows and nanoflows (loop bodies included):
#   - the expression tests that something is empty ($X = empty, $X/Member = empty, not($X != empty)) and the caption
#     asks whether it exists (exists, found, available, present, assigned, has, "... set?"; German vorhanden, existiert,
#     gibt es; Dutch bestaat, aanwezig) with no negation word
#   - the mirror: the expression tests that something is not empty and the caption asks whether it is missing (no, not,
#     missing, without, none, empty, ...n't; German kein, nicht, fehlt; Dutch geen, niet, ontbreekt)
#
# Left alone, so a clear caption is never reported:
#   - expressions with and/or, function calls, comparisons other than with empty, rule calls and enumeration splits
#   - captions that do not name the tested variable (for $X/Member: the member), that hold any word besides the tested
#     name, the existence or negation words and small words like is, the, already ("Customer has to be created?",
#     "Customer no longer anonymous?"), that hold two negation words ("Not missing?"), that join two questions with
#     and/or, or that are the expression itself
#
# The fix changes the caption only ("No role Guest?", "Role Guest missing?"): the expression and the true and false
# branches stay as they are, in flows drawn in Studio Pro too, unless the person asks to swap them.
#
# NOTE ON NAMES: installed by mx-codr into .claude/lint-rules/ (files named mxcodr_*.star are the harness's; mxcli init
# never writes or removes them).

RULE_ID = "MXC001"
RULE_NAME = "DecisionCaptionPolarity"
DESCRIPTION = "A decision's caption must ask the question its expression answers (true means yes)"
CATEGORY = "naming"
SEVERITY = "warning"

WORD = "[\\p{L}\\p{N}'’]+"

POSITIVE_EN = ("exist", "exists", "existing", "found", "available", "present", "assigned", "known", "given",
               "provided", "filled", "entered", "selected", "linked", "attached", "has", "have", "there")
POSITIVE_OTHER = ("vorhanden", "existiert", "existieren", "gefunden", "gesetzt", "zugewiesen", "verfügbar",
                  "bestaat", "bestaan", "aanwezig", "gevonden", "beschikbaar", "toegewezen")
NEGATIVE_EN = ("no", "not", "none", "nobody", "nothing", "never", "neither", "nor", "missing", "without", "empty",
               "absent", "lack", "lacks", "lacking", "unset", "unknown", "unassigned", "blank")
NEGATIVE_OTHER = ("kein", "keine", "keinen", "keiner", "keines", "nicht", "fehlt", "fehlen", "fehlend", "fehlende", "ohne",
                  "leer", "geen", "niet", "ontbreekt", "ontbreken", "zonder", "leeg")
NEGATIVE = NEGATIVE_EN + NEGATIVE_OTHER
JOINERS = ("and", "or", "und", "oder")
# words that only carry the "exists" question: allowed in a reported caption, left out of a suggested one
FILLER = ("is", "are", "does", "do", "did", "was", "were", "been", "already", "still", "yet", "any", "a", "an", "the",
          "this", "set", "ist", "sind", "der", "die", "das", "ein", "eine", "gibt", "es", "de", "het", "een", "er")

def _words(text):
    return [w.lower() for w in find_all(text, WORD)]

def _is_negative(w):
    return w in NEGATIVE or w.endswith("n't") or w.endswith("n’t")

def _subject(node):
    """The variable or member a single comparison with empty tests, and whether true means it is empty; else None."""
    if node == None:
        return None
    negated = False
    for _ in range(8):
        kind = getattr(node, "kind", "")
        if kind == "paren":
            node = node.inner
        elif kind == "unary" and getattr(node, "op", "") == "NOT":
            negated = not negated
            node = node.operand
        else:
            break
    if getattr(node, "kind", "") != "bin" or node.op not in ("=", "!="):
        return None
    left, right = node.left, node.right
    if getattr(left, "kind", "") == "empty":
        left, right = right, left
    if getattr(right, "kind", "") != "empty":
        return None
    lk = getattr(left, "kind", "")
    if lk == "variable":
        parts = [left.name]
    elif lk == "attr_path":
        parts = [left.variable] + list(left.path)
    else:
        return None
    return struct(parts = parts, member = lk == "attr_path", absent = (node.op == "=") != negated)

def _subject_words(parts):
    out = []
    for p in parts:
        for seg in p.replace(".", "_").split("_"):
            if len(seg) >= 3:
                out.append(seg.lower())
            for w in find_all(seg, "[A-Z]+[a-z0-9]*|[a-z0-9]+"):
                if len(w) >= 3:
                    out.append(w.lower())
    return out

def _is_subject(w, subject):
    for s in subject:
        if w == s or (len(s) >= 4 and w.startswith(s)) or (len(w) >= 4 and s.startswith(w)):
            return True
    return False

def _names_subject(words, subject):
    return len([w for w in words if _is_subject(w, subject)]) > 0

def _lower_first(t):
    """The first word in lower case when it is a plain word ("Role Guest" -> "role Guest"), never a name like NoRoleAssigned."""
    head, sep, tail = t.partition(" ")
    if len(head) > 1 and head[0].isupper() and head[1:] == head[1:].lower():
        return head[0].lower() + head[1:] + sep + tail
    return t

def _upper_first(t):
    return t[0].upper() + t[1:] if t else t

def _rest(caption, drop, named, fallback):
    kept = [t for t in find_all(caption, WORD) if t.lower() in named or (t.lower() not in drop and not _is_negative(t.lower()))]
    text = " ".join(kept)
    return text if text else fallback

def check():
    violations = []
    for mf in microflows():
        if mf.microflow_type == "RULE":
            continue
        for a in activities_for(mf.qualified_name, nested = True):
            if a.activity_type != "ExclusiveSplit" or not a.condition_expression or a.condition_rule:
                continue
            caption = a.caption.strip()
            expr = a.condition_expression.strip()
            if not caption or "$" in caption or caption == expr:
                continue
            subject = _subject(parse_xpath(expr))
            if subject == None:
                continue
            words = _words(caption)
            if [w for w in words if w in JOINERS]:
                continue
            named = _subject_words(subject.parts)
            # a member is named itself ("Slot available?" over $Slot/Code = empty asks about the slot, not its code)
            if not _names_subject(words, _subject_words(subject.parts[-1:]) if subject.member else named):
                continue
            # nothing but the tested name and the existence question: any other word may carry the meaning
            # ("Customer has to be created?", "Customer no longer anonymous?")
            if [w for w in words if not (_is_subject(w, named) or w in FILLER or w in POSITIVE_EN or w in POSITIVE_OTHER or _is_negative(w))]:
                continue
            # the words of the question, without the tested name's own ($EmptySlot: "empty" is the name, not a negation)
            scan = [w for w in words if w not in named]
            negatives = len([w for w in scan if _is_negative(w)])
            english = [w for w in scan if w in POSITIVE_EN] or [w for w in scan[-1:] if w == "set"]
            other = [w for w in scan if w in POSITIVE_OTHER] or [i for i in range(len(scan) - 1) if scan[i] == "gibt" and scan[i + 1] == "es"]
            where = "%s %s" % (mf.document_noun, mf.qualified_name)
            fallback = subject.parts[-1].split(".")[-1]
            # a suggested caption only for an English one; another language gets the advice in words
            foreign = [w for w in scan if w in POSITIVE_OTHER or w in NEGATIVE_OTHER] or other
            rest = _rest(caption, POSITIVE_EN + FILLER, named, fallback)
            if subject.absent and negatives == 0 and (english or other):
                swap = "!= empty"
                meaning = "true means it is empty" if subject.member else "true means it does not exist"
                if not foreign:
                    first, second = "No %s?" % _lower_first(rest), "%s missing?" % _upper_first(rest)
                    advice = "Caption it \"%s\"" % first
                    fix = "Change only this decision's caption, to \"%s\" (or \"%s\")" % (first, second)
                else:
                    advice = "Reword the caption to ask whether it is missing"
                    fix = "Change only this decision's caption, to ask whether it is missing (in the caption's own language)"
            elif not subject.absent and negatives == 1:
                swap = "= empty"
                meaning = "true means it is not empty" if subject.member else "true means it exists"
                if not foreign:
                    first = "%s exists?" % _upper_first(rest)
                    advice = "Caption it \"%s\"" % first
                    fix = "Change only this decision's caption, to \"%s\"" % first
                else:
                    advice = "Reword the caption to ask whether it exists"
                    fix = "Change only this decision's caption, to ask whether it exists (in the caption's own language)"
            else:
                continue
            violations.append(violation(
                message = "Decision \"%s\" in %s tests \"%s\": %s. %s (or, only if the person asks, swap the expression to %s and the branches)." % (caption, where, expr, meaning, advice, swap),
                location = location(module = mf.module_name, document_type = mf.document_noun_title, document_name = mf.name, document_id = mf.id),
                suggestion = "%s, so that true answers yes. Keep its expression and its true and false branches as they are (also in a flow drawn in Studio Pro); swap them only if the person asks." % fix,
            ))
    return violations
