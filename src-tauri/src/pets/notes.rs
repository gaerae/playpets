//! The notes a friend leaves on a day the two have been together a while: 100, 200, 300, 500 and
//! 1,000 days after the bond was made (bond.rs `met`), and on its date every year. What a note says
//! comes from the page's string tables when it is drawn; kept here is only which day it was for and
//! when it came, in state.json, on this computer only. The page draws them in the friend's
//! conversation, and they go as it does: Clear chat or the friend sent away clears them but keeps
//! the record, so the same day's note is not left again.
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// The days after the bond was made that bring a note, besides each year's date.
pub const MILESTONES: [i64; 5] = [100, 200, 300, 500, 1000];
/// Notes kept; the oldest goes first.
pub const NOTES_MAX: usize = 60;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Default)]
pub struct Note {
    /// The friend who left it (an id).
    #[serde(default, deserialize_with = "super::or_default")]
    pub friend: String,
    /// Days together on the day it came.
    #[serde(default, deserialize_with = "super::or_default")]
    pub days: u32,
    /// Years together, on a yearly note; 0 on one for a count of days.
    #[serde(default, deserialize_with = "super::or_default")]
    pub years: u32,
    /// When it came, in ms since 1970.
    #[serde(default, deserialize_with = "super::or_default")]
    pub at: u64,
    /// Cleared with its conversation, or its friend sent away: kept so it is not left again.
    #[serde(
        default,
        deserialize_with = "super::or_default",
        skip_serializing_if = "std::ops::Not::not"
    )]
    pub cleared: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(transparent)]
pub struct Notes(pub Vec<Note>);

/// The note `day` brings for a bond made on `met` (both YYYY-MM-DD): (days, years), or None. A bond
/// made on February 29 has its date on February 28 in the other years.
pub fn milestone(met: &str, day: &str) -> Option<(u32, u32)> {
    let days = super::days_between(met, day)?;
    if days <= 0 {
        return None;
    }
    let count = u32::try_from(days).ok()?;
    let years = day[..4].parse::<i64>().ok()? - met[..4].parse::<i64>().ok()?;
    let leap = |y: i64| (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
    let date = if &met[5..] == "02-29" && !leap(day[..4].parse().ok()?) {
        "02-28"
    } else {
        &met[5..]
    };
    if years >= 1 && &day[5..] == date {
        return Some((count, u32::try_from(years).ok()?));
    }
    MILESTONES.contains(&days).then_some((count, 0))
}

impl Notes {
    /// The notes as state.json has them; what does not read as one is left out.
    pub fn restore(raw: Option<&Value>) -> Notes {
        let mut all: Vec<Note> = raw
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
            .filter(|e| e.is_object())
            .filter_map(|e| serde_json::from_value::<Note>(e.clone()).ok())
            .filter(|n| !n.friend.is_empty() && n.days > 0)
            .collect();
        all.dedup_by(|a, b| a.friend == b.friend && a.days == b.days);
        let extra = all.len().saturating_sub(NOTES_MAX);
        all.drain(..extra);
        Notes(all)
    }

    /// Keeps the note `friend` leaves on `day` for a bond made on `met`, at `now`: the note when it
    /// is new, None when the day brings none or it was left already.
    pub fn keep(&mut self, friend: &str, met: &str, day: &str, now: u64) -> Option<Note> {
        let (days, years) = milestone(met, day)?;
        if self.0.iter().any(|n| n.friend == friend && n.days == days) {
            return None;
        }
        let note = Note {
            friend: friend.to_string(),
            days,
            years,
            at: now,
            cleared: false,
        };
        self.0.push(note.clone());
        if self.0.len() > NOTES_MAX {
            self.0.remove(0);
        }
        Some(note)
    }

    /// Clears `friend`'s notes with its conversation, keeping their record: whether any changed.
    pub fn forget_friend(&mut self, friend: &str) -> bool {
        let mut changed = false;
        for n in self.0.iter_mut().filter(|n| n.friend == friend && !n.cleared) {
            n.cleared = true;
            changed = true;
        }
        changed
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_note_comes_on_the_hundredth_days_and_each_year() {
        assert_eq!(milestone("2026-01-01", "2026-04-11"), Some((100, 0)));
        assert_eq!(milestone("2026-01-01", "2026-04-10"), None);
        assert_eq!(milestone("2026-01-01", "2026-07-20"), Some((200, 0)));
        assert_eq!(milestone("2026-01-01", "2026-10-28"), Some((300, 0)));
        assert_eq!(milestone("2026-01-01", "2027-05-16"), Some((500, 0)));
        assert_eq!(milestone("2026-01-01", "2027-01-01"), Some((365, 1)));
        assert_eq!(milestone("2026-01-01", "2028-01-01"), Some((730, 2)));
        assert_eq!(milestone("2026-01-01", "2028-09-27"), Some((1000, 0)));
        assert_eq!(milestone("2026-01-01", "2026-01-01"), None, "not the first day");
        assert_eq!(milestone("2026-05-01", "2026-01-01"), None, "nor before it");
        assert_eq!(milestone("", "2026-01-01"), None, "a bond kept without its first day");
    }

    #[test]
    fn a_bond_made_on_february_29_has_its_date_on_the_28th_in_other_years() {
        assert_eq!(milestone("2028-02-29", "2029-02-28"), Some((365, 1)));
        assert_eq!(milestone("2028-02-29", "2029-03-01"), None);
        assert_eq!(milestone("2028-02-29", "2032-02-29"), Some((1461, 4)));
        assert_eq!(milestone("2028-02-29", "2032-02-28"), None);
    }

    #[test]
    fn a_note_is_left_once_and_clearing_keeps_its_record() {
        let mut notes = Notes::default();
        let note = notes.keep("a", "2026-01-01", "2026-04-11", 5).unwrap();
        assert_eq!((note.days, note.years, note.at), (100, 0, 5));
        assert_eq!(notes.keep("a", "2026-01-01", "2026-04-11", 6), None, "left already");
        assert_eq!(notes.keep("a", "2026-01-01", "2026-04-12", 6), None, "no note that day");
        assert!(
            notes.keep("b", "2026-01-01", "2026-04-11", 7).is_some(),
            "each friend its own"
        );
        assert!(notes.forget_friend("a"));
        assert!(!notes.forget_friend("a"), "nothing left to clear");
        assert!(notes.0[0].cleared && !notes.0[1].cleared);
        assert_eq!(
            notes.keep("a", "2026-01-01", "2026-04-11", 8),
            None,
            "not left again once cleared"
        );
    }

    #[test]
    fn notes_restore_from_what_reads_as_one_and_keep_the_newest() {
        let mut raw: Vec<Value> = (1..=NOTES_MAX as u32 + 2)
            .map(|i| json!({"friend": "a", "days": i, "at": i}))
            .collect();
        raw.push(json!({"friend": "", "days": 100}));
        raw.push(json!([100]));
        raw.push(json!({"friend": "b", "days": "lots"}));
        let notes = Notes::restore(Some(&Value::Array(raw)));
        assert_eq!(notes.0.len(), NOTES_MAX);
        assert_eq!(notes.0[0].days, 3, "the oldest went first");
        assert!(serde_json::to_value(&notes.0[0]).unwrap().get("cleared").is_none());
        assert_eq!(Notes::restore(None), Notes::default());
    }
}
