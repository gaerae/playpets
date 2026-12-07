// A friend's state as the pages read it. The backend keeps the last word from a coding agent or a
// chat (`statuses[id]`: state, message, source, at); what the yard and the panels show follows
// from it here, in one place.

/** A finished or failed agent state fades after this long; working and waiting stand until the agent reports again. */
export const FADE_MS = 30 * 60 * 1000;

/** A `status` event from the backend, kept as the whole state would have kept it: an agent's hook
 * sends one friend's status, not the whole state, since it fires on every tool the agent uses. */
export function applyStatus(data, { petId, state, message, source, at }) {
  data.statuses = { ...data.statuses, [petId]: { state, message, source, at } };
}
/** A `helpers` event from the backend: how many subagents a friend's agent has at work now. */
export function applyHelpers(data, { petId, count }) {
  data.helpers = { ...data.helpers, [petId]: count };
}
/** A `busy` event from the backend: who is waiting for an answer, sent on its own as a chat starts
 * and ends. Gives the friends whose wait began or ended, the only ones drawn again. */
export function applyBusy(data, { busy }) {
  const before = data.busy ?? [];
  data.busy = busy;
  return [...new Set([...before, ...busy])].filter(id => before.includes(id) !== busy.includes(id));
}
/** The status to show for a friend, or null once an agent's done/error has faded. */
export function statusOf(data, id, now = Date.now()) {
  const s = data.statuses?.[id];
  if (!s) return null;
  const faded = s.source !== 'chat' && (s.state === 'done' || s.state === 'error') && s.at && now - s.at > FADE_MS;
  return faded ? null : s;
}
/** Whether an agent's done or error faded between two moments, so what shows it is drawn again. */
export const fadedBetween = (data, from, to) =>
  Object.keys(data.statuses ?? {}).some(id => statusOf(data, id, from) && !statusOf(data, id, to));
/** The state for the pose and the portrait: a chat's state counts too. */
export const stateOf = (data, id, now) => statusOf(data, id, now)?.state || 'idle';
/** The state a coding agent reported, for the dot, the summary line and the friend tab's pill. */
export function agentStateOf(data, id, now) {
  const s = statusOf(data, id, now);
  return s && s.source !== 'chat' ? s.state : 'idle';
}
