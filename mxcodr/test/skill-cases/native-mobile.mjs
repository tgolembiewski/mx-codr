#!/usr/bin/env node
// Skill cases for native-mobile (test-every-new-skill: discovery, effect, negative), run by hand because each
// case is a real Claude Code turn (headless, Sonnet, a few cents):
//   node mxcodr/test/skill-cases/native-mobile.mjs
// A scratch folder gets this skill and two other overlay skills in .claude/skills/ (spacing-and-layout, so a web page
// has a skill of its own to read); each prompt never names the skill.
//   discovery: the skill is read (a Skill call for it, or a Read of its SKILL.md)
//   effect:    the script it writes uses a NativePhone_ layout, a native… widget, a NativePhone bottom bar with glyph
//              icons, and no layout grid or icon-collection icon
//   negative:  a web page request does not read it
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skills = path.join(here, '..', '..', 'overlay', 'skills');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mxcodr-skillcase-'));
for (const s of ['native-mobile', 'spacing-and-layout', 'naming-and-captions']) fs.cpSync(path.join(skills, s), path.join(dir, '.claude', 'skills', s), { recursive: true });
fs.mkdirSync(path.join(dir, 'mdlsource'));

function turn(prompt) {
  const r = spawnSync('claude', ['-p', prompt, '--model', 'sonnet', '--output-format', 'stream-json', '--verbose', '--max-turns', '12',
    '--setting-sources', 'project', '--strict-mcp-config', '--permission-mode', 'acceptEdits', '--allowedTools', 'Read,Write,Edit,Glob,Grep,Skill'],
  { cwd: dir, encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 26, windowsHide: true });
  const events = (r.stdout ?? '').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const uses = events.filter(e => e.type === 'assistant').flatMap(e => e.message?.content ?? []).filter(c => c.type === 'tool_use');
  const fired = uses.some(u => (u.name === 'Skill' && /native-mobile/.test(JSON.stringify(u.input))) || (u.name === 'Read' && /native-mobile\/SKILL\.md/.test(u.input?.file_path ?? '')));
  const usage = events.find(e => e.type === 'result')?.usage;
  return { fired, uses: uses.map(u => u.name), tokens: usage ? (usage.input_tokens ?? 0) + (usage.output_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) : null };
}

const results = [];
const a = turn('Write mdlsource/phone.mdl: an MDL script for an app on our field workers\' phones, installed from the app store, that works without a connection. It lists their open jobs (entity Field.Job with Title and IsDone, which exists) and opens one to mark it done, with a bar at the bottom to switch between Jobs and Done. Only write the file; do not run anything.');
const script = fs.existsSync(path.join(dir, 'mdlsource', 'phone.mdl')) ? fs.readFileSync(path.join(dir, 'mdlsource', 'phone.mdl'), 'utf8') : '';
const layout = /layout\s*:\s*"?atlas_core"?\s*\.\s*"?nativephone_/i.test(script);
const nativeWidget = /\bnative(?:gallery|switch|badge|listviewswipe|floatingactionbutton)\b/i.test(script);
const bottomBar = /navigation\s+"?nativephone"?/i.test(script) && /icon\s*:\s*glyph\s+\d+/i.test(script);
const noWebShapes = !/\blayoutgrid\b/i.test(script) && !/icon\s*:\s*'?atlas_core\.atlas/i.test(script);
results.push(['discovery (implicit prompt)', a.fired, `tools ${a.uses.join(',')}; ${a.tokens} tokens`]);
results.push(['effect: native layout, native widget, NativePhone bottom bar with glyphs, no web shapes', layout && nativeWidget && bottomBar && noWebShapes,
  `layout ${layout}, native widget ${nativeWidget}, bottom bar ${bottomBar}, no layout grid or collection icon ${noWebShapes}`]);
const b = turn('Write mdlsource/customers.mdl: an MDL script that creates a page Sales.Customer_Overview listing customers in a data grid, opened from the web app\'s menu. Only write the file; do not run anything.');
results.push(['negative (a web page)', !b.fired, `tools ${b.uses.join(',')}; ${b.tokens} tokens`]);
for (const [name, ok, detail] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`);
console.log(`scratch: ${dir}`);
process.exit(results.every(r => r[1]) ? 0 : 1);
