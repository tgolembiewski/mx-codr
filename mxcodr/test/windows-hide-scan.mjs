// live.124: finds child_process calls without windowsHide in JS/TS sources. On Windows a node process Studio Pro
// starts with a hidden console has no console of its own, so every console program it spawns (mxcli.exe, git, cmd)
// gets a new conhost and a black window flashes, unless the spawn says windowsHide: true. Used by
// mxcodr/test/windows-hide.test.mjs (the harness overlay) and the translator's windows-hide.test.mjs (the live tool,
// setup). Not a full parser: comments and string contents are blanked, then each child_process name a file imports
// is looked up; a call must carry windowsHide: true between its parentheses, and any other use of the name (passed
// as a value, e.g. a default `run = spawnSync`) is reported too, since the option cannot be checked there.
import fs from 'node:fs';
import path from 'node:path';

export const CHILD_FUNCS = ['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync', 'fork'];
const MOD = String.raw`['"](?:node:)?child_process['"]`;
const HIDE = /\bwindowsHide\s*:\s*true\b/;

/** The source with comments, string and template text, and regex literals blanked to spaces (line breaks and length
 * kept, so offsets and line numbers match the original); template ${...} expressions stay code. */
export function blank(src) {
  const out = src.split('');
  const n = src.length;
  let i = 0;
  let lastSig = ''; // last significant code character, for telling a regex from a division
  let lastWord = '';
  const stack = []; // template nesting: brace depth at each ${
  let depth = 0;
  const wipe = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  const regexOk = () => lastSig === '' || '(,=:[!&|?{};+-*%<>~^'.includes(lastSig) || /^(return|typeof|case|in|of|delete|void|throw|new|yield|await|else|do)$/.test(lastWord);
  const template = () => { // at the char after ` or after a closing } of ${...}; returns when ` ends or ${ opens
    let s = i;
    while (i < n) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '`') { wipe(s, i); i++; lastSig = 'a'; lastWord = ''; return; }
      if (src[i] === '$' && src[i + 1] === '{') { wipe(s, i); i += 2; stack.push(depth); depth++; lastSig = '{'; lastWord = ''; return; }
      i++;
    }
    wipe(s, i);
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') { const e = src.indexOf('\n', i); const end = e < 0 ? n : e; wipe(i, end); i = end; continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); const end = e < 0 ? n : e + 2; wipe(i, end); i = end; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      wipe(i + 1, j); i = j + 1; lastSig = 'a'; lastWord = ''; continue;
    }
    if (c === '`') { i++; template(); continue; }
    if (c === '/' && regexOk()) {
      let j = i + 1; let cls = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; else if (src[j] === '/' && !cls) break;
        j++;
      }
      wipe(i + 1, j); i = j + 1; while (i < n && /[a-z]/.test(src[i])) i++; lastSig = 'a'; lastWord = ''; continue;
    }
    if (c === '{') depth++;
    if (c === '}') {
      depth--;
      if (stack.length && stack[stack.length - 1] === depth) { stack.pop(); i++; template(); continue; }
    }
    if (/[A-Za-z0-9_$]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      lastWord = src.slice(i, j); lastSig = 'a'; i = j; continue;
    }
    if (!/\s/.test(c)) { lastSig = c; lastWord = ''; }
    i++;
  }
  return out.join('');
}

/** Local names bound to child_process: { names: Map<local, original>, namespaces: Set<local>, spans: [a, b][] } with
 * the spans of the import/require statements themselves (not uses). */
export function bindings(src) {
  const names = new Map(); const namespaces = new Set(); const spans = [];
  const list = (body, sep) => {
    for (const part of body.split(',')) {
      const m = part.trim().match(new RegExp(String.raw`^(\w+)(?:\s*${sep}\s*(\w+))?$`));
      if (m && CHILD_FUNCS.includes(m[1])) names.set(m[2] ?? m[1], m[1]);
    }
  };
  for (const m of src.matchAll(new RegExp(String.raw`import\s+([^;]*?)\s+from\s+${MOD}`, 'g'))) {
    spans.push([m.index, m.index + m[0].length]);
    const clause = m[1];
    const ns = clause.match(/\*\s+as\s+(\w+)/); if (ns) namespaces.add(ns[1]);
    const def = clause.match(/^(\w+)\s*(,|$)/); if (def) namespaces.add(def[1]);
    const braces = clause.match(/\{([^}]*)\}/); if (braces) list(braces[1], 'as');
  }
  const req = String.raw`(?:require\s*\(\s*${MOD}\s*\)|(?:await\s+)?import\s*\(\s*${MOD}\s*\))`;
  for (const m of src.matchAll(new RegExp(String.raw`(?:const|let|var)\s+(\{[^}]*\}|\w+)\s*=\s*${req}(?!\s*\.)`, 'g'))) {
    spans.push([m.index, m.index + m[0].length]);
    if (m[1].startsWith('{')) list(m[1].slice(1, -1), ':'); else namespaces.add(m[1]);
  }
  return { names, namespaces, spans };
}

const lineOf = (src, at) => src.slice(0, at).split('\n').length;

/** The end (index after) of the parenthesised group opening at `open` in blanked code. */
function closeParen(code, open) {
  let d = 0;
  for (let k = open; k < code.length; k++) {
    if (code[k] === '(') d++;
    else if (code[k] === ')' && --d === 0) return k + 1;
  }
  return code.length;
}

/** Every child_process use in one source: [{ line, name, kind: 'call' | 'reference', hidden }]. */
export function scanSource(src) {
  const { names, namespaces, spans } = bindings(src);
  if (!names.size && !namespaces.size && !new RegExp(MOD).test(src)) return [];
  const code = blank(src);
  const inSpan = at => spans.some(([a, b]) => at >= a && at < b);
  const found = [];
  const look = (re, name) => {
    for (const m of code.matchAll(re)) {
      const at = m.index + m[1].length;
      if (inSpan(at)) continue;
      const after = m.index + m[0].length;
      let k = after; while (k < code.length && /\s/.test(code[k])) k++;
      if (code[k] === '(') {
        const end = closeParen(code, k);
        found.push({ line: lineOf(src, at), name, kind: 'call', hidden: HIDE.test(code.slice(k, end)) });
      } else {
        found.push({ line: lineOf(src, at), name, kind: 'reference', hidden: false });
      }
    }
  };
  for (const [local, orig] of names) look(new RegExp(String.raw`(^|[^\w$.])${local}\b`, 'g'), orig);
  // inline: require('node:child_process').spawnSync(...), (await import('node:child_process')).spawn(...)
  for (const m of src.matchAll(new RegExp(String.raw`(?:require\s*\(\s*${MOD}\s*\)|\(\s*await\s+import\s*\(\s*${MOD}\s*\)\s*\))\s*\.\s*(\w+)`, 'g'))) {
    if (!CHILD_FUNCS.includes(m[1])) continue;
    let k = m.index + m[0].length; while (k < code.length && /\s/.test(code[k])) k++;
    if (code[k] === '(') found.push({ line: lineOf(src, m.index), name: m[1], kind: 'call', hidden: HIDE.test(code.slice(k, closeParen(code, k))) });
    else found.push({ line: lineOf(src, m.index), name: m[1], kind: 'reference', hidden: false });
  }
  for (const ns of namespaces) {
    for (const m of code.matchAll(new RegExp(String.raw`(^|[^\w$.])${ns}\s*\.\s*(\w+)\b`, 'g'))) {
      if (!CHILD_FUNCS.includes(m[2])) continue;
      const at = m.index + m[1].length;
      if (inSpan(at)) continue;
      let k = m.index + m[0].length; while (k < code.length && /\s/.test(code[k])) k++;
      if (code[k] === '(') {
        const end = closeParen(code, k);
        found.push({ line: lineOf(src, at), name: m[2], kind: 'call', hidden: HIDE.test(code.slice(k, end)) });
      } else found.push({ line: lineOf(src, at), name: m[2], kind: 'reference', hidden: false });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

/** The JS/TS files under each root (a file or a directory), test folders and node_modules left out. */
export function sourceFiles(roots) {
  const files = [];
  const walk = p => {
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      for (const e of fs.readdirSync(p).sort()) {
        if (e === 'node_modules' || e === 'test' || e === 'tests-fixtures' || e.startsWith('.')) continue;
        walk(path.join(p, e));
      }
    } else if (/\.(mjs|cjs|js|ts)$/.test(p) && !/\.test\.(mjs|cjs|js|ts)$/.test(p) && !p.endsWith('.d.ts')) files.push(p);
  };
  for (const r of roots) if (fs.existsSync(r)) walk(r);
  return files;
}

/** The uses that may open a console window: calls without windowsHide and bare references. "file:line name kind". */
export function offenders(roots, base) {
  const out = [];
  for (const f of sourceFiles(roots)) {
    for (const u of scanSource(fs.readFileSync(f, 'utf8'))) {
      if (u.kind === 'call' && u.hidden) continue;
      out.push(`${path.relative(base, f).split(path.sep).join('/')}:${u.line} ${u.name} ${u.kind}`);
    }
  }
  return out;
}
