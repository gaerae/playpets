// A coding agent that hands work to subagents gets help in the yard: for each subagent at work
// (`data.helpers[id]`, agent/mod.rs), a friend with nothing to do and no agent of its own comes to
// stand beside the friend whose agent it is and works with it, then goes back to its place when
// the subagent is done. No counter and no new drawing: the yard shows it with the friends it has
// (docs/design/2026-11-11-agent-workspaces.md, follow-up of 2026-12-07).
import { data, views } from '../core/state.js';
import { agentStateOf } from '../core/status.js';
import { feetAt, footTarget, sizeOf } from './field.js';
import { isFree, release, sendTo, setDoing, strolling } from './trips.js';
import { pose } from './views.js';

/** Brings or lets go of helpers until each friend has as many as its agent's subagents at work,
 * as far as there are free friends. Run when the count changes (app.js), and when the yard is drawn
 * again (render.js), where a friend may have left or every friend was let go in a new place. */
export function seeToHelpers() {
  const wanted = data.helpers || {},
    all = [...views.values()];
  // The last to come goes first; a friend that left takes its whole team's help with it.
  const teams = new Map();
  for (const v of all) if (v.helping) teams.set(v.helping, [...(teams.get(v.helping) || []), v]);
  for (const [id, team] of teams) {
    team.sort((a, b) => a.helpSlot - b.helpSlot);
    for (const v of team.slice(views.has(id) ? wanted[id] || 0 : 0)) goHome(v);
  }
  const linked = new Set(Object.values(data.agentPets || {}));
  for (const [id, count] of Object.entries(wanted)) {
    const boss = views.get(id);
    if (!boss) continue;
    const taken = new Set(all.filter(v => v.helping === id).map(v => v.helpSlot));
    if (taken.size >= count) continue;
    const free = all
      .filter(v => v !== boss && !v.helping && (isFree(v) || strolling(v)) && !linked.has(v.pet.id))
      .filter(v => agentStateOf(data, v.pet.id) === 'idle')
      .sort((a, b) => Math.hypot(a.x - boss.x, a.y - boss.y) - Math.hypot(b.x - boss.x, b.y - boss.y));
    for (const v of free) {
      if (taken.size >= count) break;
      let slot = 0;
      while (taken.has(slot)) slot++;
      taken.add(slot);
      comeToHelp(v, boss, slot);
    }
  }
}

/** The busy friend set off for a spot of its agent's (duty.js): its helpers go along. */
export function followBoss(boss) {
  for (const v of views.values()) if (v.helping === boss.pet.id) comeToHelp(v, boss, v.helpSlot);
}

// Where the helper in `slot` (0 first) stands: a body to the right of where its busy friend is, or
// is on its way to, the next to its left, then two bodies away; a side the yard's edge cuts off
// gives way to the other.
function besideBoss(v, boss, slot) {
  const at = boss.target ?? boss,
    foot = feetAt(boss.pet, at),
    away = (Math.floor(slot / 2) + 1) * sizeOf(v.pet) * 0.9;
  let side = slot % 2 ? -1 : 1;
  const spot = s => footTarget(v, foot.x + s * away, foot.y, 0);
  let target = spot(side);
  if (Math.abs(target.x - at.x) < 0.01) target = spot((side = -side));
  return target;
}

// Comes to stand beside the busy friend and works there until it is let go or anything takes it.
// Its work is a doing drawn as working (motion.js), so the yard keeps its calm pace meanwhile.
function comeToHelp(v, boss, slot) {
  const id = boss.pet.id,
    end = () => {
      if (v.helping === id) v.helping = null;
    };
  sendTo(v, besideBoss(v, boss, slot), {
    save: false,
    own: true,
    cancel: end,
    arrive: () => setDoing(v, { end, pose: 'working' }),
  });
  // After sendTo, whose release ended any help it gave before.
  v.helping = id;
  v.helpSlot = slot;
}

// How long a helper is pleased with the work before it strolls back.
const PLEASED_MS = 1200;
// The subagent is done: a helper is pleased for a moment, then strolls back to its own place,
// unless something else took it meanwhile.
function goHome(v) {
  v.helping = null;
  release(v);
  pose(v, 'done', PLEASED_MS);
  setTimeout(() => {
    if (!v.helping && isFree(v)) sendTo(v, { x: v.pet.x, y: v.pet.y }, { save: false, slow: true, own: true });
  }, PLEASED_MS);
}
