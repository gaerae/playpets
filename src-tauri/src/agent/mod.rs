//! Coding agents and the app: the same binary run as a command (cli: hooks, MCP, status
//! commands; run: a command the friend works on) reaches the running app through a local HTTP bridge (bridge). What agents report
//! is shown on the friend and remembered so the pet can talk about it.
pub mod bridge;
pub mod cli;
pub mod connect;
pub mod hooks;
pub mod kinds;
mod run;
pub mod snippets;

use crate::app::{AppData, Shared, Source, lock, pet_name, push_event, require_pet, set_status};
use crate::chat::prompt;
use crate::i18n;
use serde_json::{Value, json};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Manager};

/// A subagent at work for a friend's agent: a friend comes to help while it runs
/// (src/yard/helpers.js). Not saved.
#[derive(Clone, Debug)]
pub struct HelperRun {
    /// The session it works for (`claude:<session>`), and its run where the agent names one.
    pub by: String,
    pub id: String,
    pub at: u64,
}

/// A run whose end never came (a hook that failed, an agent that quit) is let go after this long.
const HELPER_MS: u64 = 30 * 60 * 1000;
/// Helpers at most for one friend: more would crowd the yard, and few have so many friends.
const MAX_HELPERS: usize = 4;

/// A run started or ended; gives how many are at work now. An end with no id lets go of the
/// session's oldest run, as Cursor's subagentStop names none.
fn tally(runs: &mut Vec<HelperRun>, started: bool, by: &str, id: &str, now: u64) -> usize {
    prune(runs, now);
    let same = |r: &HelperRun| r.by == by && r.id == id;
    if started {
        match runs.iter_mut().find(|r| !id.is_empty() && same(r)) {
            Some(run) => run.at = now,
            None => runs.push(HelperRun {
                by: by.into(),
                id: id.into(),
                at: now,
            }),
        }
        if runs.len() > MAX_HELPERS {
            runs.remove(0);
        }
    } else if let Some(at) = runs
        .iter()
        .position(|r| if id.is_empty() { r.by == by } else { same(r) })
    {
        runs.remove(at);
    }
    runs.len()
}

/// Lets go of the runs whose end never came; gives how many are left.
fn prune(runs: &mut Vec<HelperRun>, now: u64) -> usize {
    runs.retain(|r| fresh(r, now));
    runs.len()
}
fn fresh(run: &HelperRun, now: u64) -> bool {
    now.saturating_sub(run.at) < HELPER_MS
}
/// How many of a friend's runs are at work, as the pages are told (app.rs public_state), whether
/// or not the last prune has let the stale ones go yet.
pub fn at_work(runs: &[HelperRun], now: u64) -> usize {
    runs.iter().filter(|r| fresh(r, now)).count()
}
/// The session reported work: its runs are still going, however long they take.
fn keep_busy(runs: &mut [HelperRun], by: &str, now: u64) {
    for run in runs.iter_mut().filter(|r| !by.is_empty() && r.by == by) {
        run.at = now;
    }
}

static PRUNING: AtomicBool = AtomicBool::new(false);
/// How often the runs are looked over while any is at work.
const PRUNE_EVERY: Duration = Duration::from_secs(60);
/// While any run is at work, one thread looks them over every minute and lets go of those whose
/// end never came, so a helper does not stay until the agent's next subagent. It waits without the
/// state and stops when none is left.
fn prune_later(app: &AppHandle) {
    if PRUNING.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        loop {
            std::thread::sleep(PRUNE_EVERY);
            let state = app.state::<Shared>();
            let mut d = lock(&state);
            let now = crate::app::now_ms();
            for (pet_id, runs) in d.helpers.iter_mut() {
                let before = runs.len();
                helpers_now(&app, pet_id, before, prune(runs, now));
            }
            if d.helpers.values().all(Vec::is_empty) {
                // Cleared while the state is held: a run started after this starts a thread again.
                PRUNING.store(false, Ordering::SeqCst);
                break;
            }
        }
    });
}

/// The session ended or was cancelled: its runs end with it.
fn end_session(runs: &mut Vec<HelperRun>, by: &str) -> usize {
    if !by.is_empty() {
        runs.retain(|r| r.by != by);
    }
    runs.len()
}

/// Tells the pages how many helpers a friend has when that changed.
fn helpers_now(app: &AppHandle, pet_id: &str, before: usize, count: usize) {
    if before != count {
        push_event(app, &json!({"type": "helpers", "petId": pet_id, "count": count}));
    }
}

/// An event from the bridge: a status or a line to say is shown and remembered; a reaction is
/// only shown, and a helper only counted.
fn on_event(app: &AppHandle, d: &mut AppData, event: bridge::AgentEvent) {
    use bridge::AgentEvent::*;
    let (pet_id, kind, state, message, by) = match &event {
        Status {
            pet_id,
            state,
            message,
            by,
        } => (pet_id.clone(), "status", state.clone(), message.clone(), by.clone()),
        Say { pet_id, message } => (pet_id.clone(), "say", String::new(), message.clone(), String::new()),
        React { pet_id, action } => {
            if require_pet(d, pet_id).is_ok() {
                push_event(app, &json!({"type": "play", "action": action, "petId": pet_id}));
            }
            return;
        }
        Helper {
            pet_id,
            started,
            id,
            by,
        } => {
            if require_pet(d, pet_id).is_ok() {
                let runs = d.helpers.entry(pet_id.clone()).or_default();
                let before = runs.len();
                let count = tally(runs, *started, by, id, crate::app::now_ms());
                helpers_now(app, pet_id, before, count);
                if count > 0 {
                    prune_later(app);
                }
            }
            return;
        }
    };
    if require_pet(d, &pet_id).is_err() {
        return;
    }
    // Hooks report in codes (`@tool Bash`); they are worded here, once, in the app's language,
    // before the activity notes and the status both take the words.
    let message = i18n::agent_message(&message);
    prompt::record_activity(
        d.activity.entry(pet_id.clone()).or_default(),
        prompt::Activity {
            at: crate::app::now_ms(),
            kind: kind.into(),
            state: state.clone(),
            message: message.clone(),
        },
    );
    if kind == "say" {
        push_event(app, &json!({"type": "say", "petId": pet_id, "message": message}));
    } else {
        // The session ended or its turn was called off: its helpers go too. Any other word from it
        // keeps its runs going.
        if let Some(runs) = d.helpers.get_mut(&pet_id) {
            if state == "idle" {
                let before = runs.len();
                let count = end_session(runs, &by);
                helpers_now(app, &pet_id, before, count);
            } else {
                keep_busy(runs, &by, crate::app::now_ms());
            }
        }
        set_status(app, d, &pet_id, &state, &message, Source::Agent, &by);
    }
}

/// Starts the bridge. Its port and token change with every start and are left in bridge.json
/// for hooks, MCP and the CLI to read.
pub fn start(app: &tauri::App) {
    let token = format!("{}{}", uuid::Uuid::new_v4().simple(), uuid::Uuid::new_v4().simple());
    let handle = app.handle().clone();
    let list: Arc<dyn Fn() -> Value + Send + Sync> = Arc::new(move || {
        let state = handle.state::<Shared>();
        let d = lock(&state);
        json!(
            d.pets
                .iter()
                .map(|p| {
                    let status = d.statuses.get(&p.id);
                    let state = status.map_or("idle", |s| s.state.as_str());
                    // "chat" when the state is a chat answer on its way rather than an agent's turn.
                    let source = status.map_or(json!(""), |s| json!(s.source));
                    // Who reported it, for an idle notice to tell its own turn (agent/hooks.rs).
                    let by = status.map_or("", |s| s.by.as_str());
                    json!({"id": p.id, "name": pet_name(&d, p, ""), "state": state, "source": source, "by": by})
                })
                .chain(d.parked_pets.iter().map(|p| json!({"id": p["id"], "parked": true})))
                .collect::<Vec<_>>()
        )
    });
    let handle = app.handle().clone();
    let event: Arc<dyn Fn(bridge::AgentEvent) + Send + Sync> = Arc::new(move |event| {
        let state = handle.state::<Shared>();
        let mut d = lock(&state);
        on_event(&handle, &mut d, event);
    });
    let started = bridge::start(token.clone(), list, event);
    let state = app.state::<Shared>();
    match started {
        // Written without the state's lock: a write held a moment by another program is tried again
        // (store.rs), and nothing else should wait for it.
        Ok(b) => {
            let store = crate::store::Store {
                dir: lock(&state).store.dir.clone(),
            };
            let _ = store.write_private("bridge.json", &json!({"port": b.port, "token": token}));
        }
        Err(_) => lock(&state).warnings.push(i18n::t("bridge.failed")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn helpers_come_with_each_subagent_and_go_when_it_ends_or_its_session_does() {
        let mut runs = Vec::new();
        let start = |runs: &mut Vec<HelperRun>, by: &str, id: &str, at| tally(runs, true, by, id, at);
        let stop = |runs: &mut Vec<HelperRun>, by: &str, id: &str, at| tally(runs, false, by, id, at);
        assert_eq!(start(&mut runs, "claude:s1", "a1", 0), 1);
        assert_eq!(
            start(&mut runs, "claude:s1", "a1", 5),
            1,
            "the same run told twice is one helper"
        );
        assert_eq!(start(&mut runs, "claude:s1", "a2", 10), 2);
        assert_eq!(start(&mut runs, "claude:s2", "", 20), 3);
        assert_eq!(
            start(&mut runs, "claude:s2", "", 30),
            4,
            "runs with no id are each a helper"
        );
        assert_eq!(stop(&mut runs, "claude:s1", "a1", 40), 3);
        assert_eq!(
            stop(&mut runs, "claude:s1", "zz", 40),
            3,
            "an end nobody started changes nothing"
        );
        // An end with no id lets the session's oldest helper go (Cursor's subagentStop).
        assert_eq!(stop(&mut runs, "claude:s2", "", 50), 2);
        assert_eq!(
            runs.iter()
                .filter(|r| r.by == "claude:s2")
                .map(|r| r.at)
                .collect::<Vec<_>>(),
            [30]
        );
        assert_eq!(end_session(&mut runs, "claude:s2"), 1);
        assert_eq!(end_session(&mut runs, ""), 1, "a status nobody named ends nothing");
        // A run whose end never came is let go after a while.
        assert_eq!(tally(&mut runs, true, "codex:t", "b", HELPER_MS + 11), 1);
        // A few at most.
        for i in 0..20 {
            tally(&mut runs, true, "grok:g", &i.to_string(), HELPER_MS + 20);
        }
        assert_eq!(runs.len(), MAX_HELPERS);
    }

    #[test]
    fn a_run_whose_end_never_came_is_let_go_unless_its_session_still_works() {
        let mut runs = Vec::new();
        tally(&mut runs, true, "claude:s1", "a", 0);
        tally(&mut runs, true, "claude:s2", "b", 0);
        // Its session still reports work: its run is still at work.
        keep_busy(&mut runs, "claude:s1", HELPER_MS - 1);
        assert_eq!(
            at_work(&runs, HELPER_MS),
            1,
            "counted as the yard shows it, before any prune"
        );
        assert_eq!(prune(&mut runs, HELPER_MS), 1);
        assert_eq!(runs[0].by, "claude:s1");
        assert_eq!(prune(&mut runs, 2 * HELPER_MS), 0);
        keep_busy(&mut runs, "", 0);
    }
}
