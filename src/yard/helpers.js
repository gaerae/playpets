// A coding agent that hands work to subagents gets help in the yard: for each subagent at work
// (`data.helpers[id]`, agent/mod.rs), a friend with nothing to do and no agent of its own comes to
// stand beside the friend whose agent it is and works with it, then goes back to its place when
// the subagent is done. No counter and no new drawing: the yard shows it with the friends it has
// (docs/design/2026-11-11-agent-workspaces.md, follow-up of 2026-12-07).
import { data, views } from '../core/state.js';
import { agentStateOf } from '../core/status.js';
import { footOf, footTarget, sizeOf } from './field.js';
import { isFree, release, sendTo, setDoing } from './trips.js';
import { pose } from './views.js';

/** Brings or lets go of helpers until each friend has as many as its agent's subagents at work,
 * as far as there are free friends. Run when the count changes (app.js), and in a new place, where
 * every friend was let go (worldChanged). */
export function seeToHelpers() {
  const wanted = data.helpers || {};
  const helping = [...views.values()].filter(v => v.helping);
  for (const v of helping) {
    const team = helping.filter(o => o.helping === v.helping);
    if (!views.has(v.helping) || team.indexOf(v) >= (wanted[v.helping] || 0)) goHome(v);
  }
  const linked = new Set(Object.values(data.agentPets || {}));
  for (const [id, count] of Object.entries(wanted)) {
    const boss = views.get(id);
    if (!boss) continue;
    let nth = [...views.values()].filter(v => v.helping === id).length;
    const free = [...views.values()]
      .filter(v => v !== boss && !v.helping && isFree(v) && !linked.has(v.pet.id))
      .filter(v => agentStateOf(data, v.pet.id) === 'idle')
      .sort((a, b) => Math.hypot(a.x - boss.x, a.y - boss.y) - Math.hypot(b.x - boss.x, b.y - boss.y));
    for (const v of free.slice(0, Math.max(0, count - nth))) comeToHelp(v, boss, nth++);
  }
}

// The `nth` helper (0 first) stands a body to the friend's right, the next to its left, then two
// bodies away, and works there until it is let go or anything takes it.
function comeToHelp(v, boss, nth) {
  const foot = footOf(boss),
    side = nth % 2 ? -1 : 1,
    away = Math.floor(nth / 2) + 1;
  v.helping = boss.pet.id;
  const end = () => {
    if (v.helping === boss.pet.id) v.helping = null;
    if (v.pose === 'working' && v.until === Infinity) v.until = 0;
  };
  sendTo(v, footTarget(v, foot.x + side * away * sizeOf(v.pet) * 0.9, foot.y, 0), {
    save: false,
    own: true,
    cancel: end,
    arrive: () => {
      setDoing(v, { end });
      pose(v, 'working', Infinity);
    },
  });
}

// Lets go of a helper where it is, its work done.
function letGo(v) {
  v.helping = null;
  release(v);
}

// How long a helper is pleased with the work before it strolls back.
const PLEASED_MS = 1200;
// The subagent is done: a helper is pleased for a moment, then strolls back to its own place,
// unless something else took it meanwhile.
function goHome(v) {
  letGo(v);
  pose(v, 'done', PLEASED_MS);
  setTimeout(() => {
    if (!v.helping && isFree(v)) sendTo(v, { x: v.pet.x, y: v.pet.y }, { save: false, slow: true, own: true });
  }, PLEASED_MS);
}
