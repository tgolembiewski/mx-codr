// Own model (2026-12-08, owner): an opt-in switch for a model whose weights know MDL syntax (the LoRA-trained local
// model). On, the rule texts stop asking for syntax look-ups before writing: templates/mxcodr.md's "before
// `./mxcli syntax`" becomes "before you write MDL", and templates/own-model.md is appended, which tells the model to
// write MDL from what it knows, check it, look syntax up only after a failed check or for a construct it has not used
// yet, and which wins over the lines of mxcli's own files (the "before any skill" row mxcli writes into CLAUDE.md and
// AGENTS.md, the "Find it fast" line of mxcli's skills) that the harness cannot change: `mxcli init` writes them again.
// The project skills, the skill gate and every check stay as they are. Off (the default) every function here returns
// its input unchanged, so what is installed is byte for byte what it was.
// The choice is recorded as `ownModel: true` in .mxcodr/installed.json (left out when off); the skill gate reads it
// there for its deny message (lib/skill-gate/common.mjs ownModelOn).
import { readTemplate } from './templates.mjs';

export const OWN_MODEL_TEMPLATE = 'own-model.md';
// templates/mxcodr.md, line 3: the project skills come before the plan and before a syntax look-up
export const SYNTAX_STEP = 'Before you write the plan and before `./mxcli syntax`, read';
export const SYNTAX_STEP_OWN = 'Before you write the plan and before you write MDL, read';
// the check the section names: live mode's tool (Studio Pro has the app open), else mxcli's
export const CHECK = { live: './mxcodr-live check <file>', file: './mxcli check <file> -p <app>.mpr --references' };

/** The own-model section (templates/own-model.md) with the check command of the mode. */
export const ownModelSection = ({ live = false } = {}) => readTemplate(OWN_MODEL_TEMPLATE).replace('{{CHECK}}', live ? CHECK.live : CHECK.file);

/** The always-on rule text for an own model: the syntax step reworded (when the project-skills section is still
 * there: skillsOff can remove it whole) and the own-model section at the end. Off: the text as it is. */
export function ruleForOwnModel(text, { ownModel = false, live = false } = {}) {
  if (!ownModel) return text;
  if (text.includes(SYNTAX_STEP)) text = text.replace(SYNTAX_STEP, SYNTAX_STEP_OWN);
  else if (text.includes('# Read the project skill before you build its part\n')) throw new Error('templates/mxcodr.md no longer has "Before you write the plan and before `./mxcli syntax`, read"');
  return text.trimEnd() + '\n\n' + ownModelSection({ live });
}
