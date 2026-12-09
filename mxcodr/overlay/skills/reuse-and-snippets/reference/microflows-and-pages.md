# Reuse: the decision, microflows and pages, in full

The reuse-and-snippets skill states these rules in short; here they are with their reasons. Links are written
from the skill's own folder (one level up from this file).

Copy-paste is the cheapest thing to do today and the most expensive thing to own.
This skill is the rule for when to extract something shared — and, just as
importantly, when not to.

## When to Use This Skill

Use it when:

- The same business step is about to appear in a second microflow
- The same widget block is about to appear on a second page
- You are building a second screen that resembles one that already exists
- You are reviewing a page or microflow that looks duplicated

## The test that decides it

**Reuse when the two copies are the same *business* thing, not when they merely
look alike.** Two blocks of identical widgets that belong to different business
owners will diverge on the next change request, and a shared snippet then becomes
a knot of conditional visibility. Two blocks that mean the same thing will change
together whether or not you extracted them.

Ask: *when this changes, must the other one change too?*

- **Yes** — extract. One definition, used twice.
- **No** — leave the duplication. It is two things that happen to look alike.
- **Do not know yet** — leave it. Extract on the second real change, not on the
  first resemblance.

## Microflows

Reuse a microflow rather than copying it when it is the same business step.
Once a second flow needs that logic, extract it into a `SUB_` microflow and call
it from both.

The prefixes (`ACT_`, `SUB_`, `DS_`, `VAL_`) and the standard shapes live in
[patterns-crud](../../../.ai-context/skills/patterns-crud/SKILL.md) — follow them rather than inventing a
parallel convention here.

```mdl
-- The shared business step, defined once
create microflow Sales.SUB_Order_ApplyDiscount (
  $Order: Sales.Order
)
returns Boolean as $Applied
begin
  declare $Applied Boolean = true;
  change $Order (TotalAmount = $Order/TotalAmount * 0.9);
  return $Applied;
end;
```

Both `ACT_Order_Save` and `ACT_Order_Confirm` then call
`Sales.SUB_Order_ApplyDiscount` instead of each carrying its own copy of the
calculation.

Before you extract, find out who else already does this:

```bash
./mxcli -p project.mpr -c "search 'discount'"
./mxcli -p project.mpr -c "show callers of Sales.SUB_Order_ApplyDiscount"
```

A `SUB_` with exactly one call site and no prospect of a second is not reuse — it
is an extra hop. Count **call sites, not calling flows**: ten calls from one seed
flow, each with different arguments, is reuse of the most literal kind, while one
call from one flow is a hop. Extract for a real second call site, or to name a step
that is genuinely hard to read inline.

## Pages

Share a page only when it is genuinely the same job.

A page that is 80% the same but needs a different title, a different button and
one hidden field is **two pages**, not one shared page with three conditions on
it. The conditions are what make a shared page unmaintainable, and they multiply
with every later variation.

What is usually shareable is not the page — it is a region of it. That is a
snippet.

