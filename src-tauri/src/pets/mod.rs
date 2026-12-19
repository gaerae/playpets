//! Pets: the files on this computer (catalog), bringing new ones in from a page (importer), the
//! friends made from them in the yard (model), the garden they grow (garden), the album (album),
//! friendship (bond), a friend's daily wish (wish), the year-end letters (letters), and what the yard is made of (content, from src/content/catalog.json and
//! the seasonal events in src/content/events.json).
pub mod actions;
pub mod album;
pub mod bond;
pub mod builtin;
pub mod catalog;
pub mod content;
pub mod discovery;
pub mod garden;
pub mod importer;
pub mod letters;
pub mod model;
pub mod notes;
pub mod wish;

/// A field added to state.json in a later version, read leniently: a value of the wrong type
/// (an edited file) becomes the default instead of dropping the gift or bond it belongs to.
pub(crate) fn or_default<'de, D, T>(d: D) -> Result<T, D::Error>
where
    D: serde::Deserializer<'de>,
    T: serde::de::DeserializeOwned + Default,
{
    let v = <serde_json::Value as serde::Deserialize>::deserialize(d)?;
    Ok(serde_json::from_value(v).unwrap_or_default())
}

/// A thing's own size in the yard and on the desktop, one of five steps, Medium (1) when a save has
/// none or a number that is not a step (docs/design/2026-12-19-resize-things.md).
#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq)]
#[serde(transparent)]
pub struct Scale(pub f64);

/// Tiny, Small, Medium, Large and Huge, as a friend's sizes are named.
pub const SCALES: [f64; 5] = [0.5, 0.75, 1.0, 1.25, 1.5];

impl Default for Scale {
    fn default() -> Self {
        Scale(1.0)
    }
}

impl Scale {
    /// The step `v` is, or none for any other number.
    pub fn of(v: f64) -> Option<Self> {
        SCALES.contains(&v).then_some(Scale(v))
    }

    pub fn is_medium(&self) -> bool {
        self.0 == 1.0
    }
}

/// A friend's five sizes in pixels, Tiny to Huge: the settings' slider steps (model.rs).
pub const FRIEND_SIZES: [f64; 5] = [64.0, 96.0, 128.0, 160.0, 192.0];

/// Which of the five sizes the friend, gift, flower or tree `id` is, 0 (Tiny) to 4 (Huge); None for
/// one not there. One between steps reads as Medium, as the yard's Size row reads it.
pub fn size_step(pets: &[model::Pet], garden: &garden::Garden, id: &str) -> Option<usize> {
    let step = |at: Option<usize>| at.unwrap_or(2);
    if let Some(p) = pets.iter().find(|p| p.id == id) {
        return Some(step(FRIEND_SIZES.iter().position(|&s| s == p.size)));
    }
    let scale = garden
        .decor
        .iter()
        .find(|d| d.id == id)
        .map(|d| d.scale)
        .or_else(|| garden.plants.iter().find(|p| p.id == id).map(|p| p.scale))
        .or_else(|| garden.trees.iter().find(|t| t.id == id).map(|t| t.scale))?;
    Some(step(SCALES.iter().position(|&s| s == scale.0)))
}

/// Gives the friend, gift, flower or tree `id` the `step`-th of the five sizes.
pub fn resize(pets: &mut [model::Pet], garden: &mut garden::Garden, id: &str, step: usize) -> Result<(), String> {
    let (Some(&size), Some(&scale)) = (FRIEND_SIZES.get(step), SCALES.get(step)) else {
        return Err(crate::i18n::t("error.bad_request"));
    };
    if let Some(p) = pets.iter_mut().find(|p| p.id == id) {
        p.size = size;
        return Ok(());
    }
    let what = if garden.decor.iter().any(|d| d.id == id) {
        "decor"
    } else if garden.plants.iter().any(|p| p.id == id) {
        "plant"
    } else {
        "tree"
    };
    garden.set_scale(what, id, scale)
}

impl<'de> serde::Deserialize<'de> for Scale {
    fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let v = <serde_json::Value as serde::Deserialize>::deserialize(d)?;
        Ok(v.as_f64().and_then(Scale::of).unwrap_or_default())
    }
}

/// The latest date it is anywhere on Earth at `now_ms` (UTC+14), as YYYY-MM-DD. A day the page
/// names (its own local date) is never after it; one that is comes from a clock set ahead, and is
/// refused rather than kept, which would hold back the days after (bond.rs, garden.rs).
pub fn latest_day(now_ms: u64) -> String {
    // Days since 1970 to a civil date (H. Hinnant's algorithm).
    let z = ((now_ms / 1000 + 14 * 3600) / 86_400) as i64 + 719_468;
    let (era, doe) = (z.div_euclid(146_097), z.rem_euclid(146_097));
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let (d, m) = (doy - (153 * mp + 2) / 5 + 1, if mp < 10 { mp + 3 } else { mp - 9 });
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!("{y:04}-{m:02}-{d:02}")
}

/// Days from one date (garden::is_day) to another, negative when `to` is before `from`.
pub fn days_between(from: &str, to: &str) -> Option<i64> {
    Some(day_number(to)? - day_number(from)?)
}
/// Days since 1970-01-01 for a date (H. Hinnant's algorithm, the other way from latest_day).
fn day_number(day: &str) -> Option<i64> {
    if !garden::is_day(day) {
        return None;
    }
    let part = |range: std::ops::Range<usize>| day[range].parse::<i64>().ok();
    let (y, m, d) = (part(0..4)?, part(5..7)?, part(8..10)?);
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    Some(era * 146_097 + doe - 719_468)
}

/// Whether `day` is a date (garden::is_day) that has come somewhere by `now_ms`.
pub fn has_come(day: &str, now_ms: u64) -> bool {
    garden::is_day(day) && day <= latest_day(now_ms).as_str()
}

/// A day saved from a clock that was set ahead (or not a date at all) would hold back every day
/// until it comes: the bonds' days, the last gift's and ornament's day, and a wish,
/// after `latest` are forgotten at start.
pub fn forget_days_after(bonds: &mut bond::Bonds, garden: &mut garden::Garden, latest: &str) {
    for b in bonds.0.values_mut() {
        if !garden::is_day(&b.day) || b.day.as_str() > latest {
            b.day.clear();
            b.today = 0;
            b.pat_today = 0;
            b.time_today = 0;
        }
        if b.met.as_str() > latest {
            b.met.clear();
        }
    }
    if garden.gift_day.as_str() > latest {
        garden.gift_day.clear();
        garden.gift_wait = None;
    }
    if garden.ornament_day.day.as_str() > latest {
        garden.ornament_day = garden::OrnamentDay::default();
    }
    if garden.wish.as_ref().is_some_and(|w| w.day.as_str() > latest) {
        garden.wish = None;
    }
}

/// The limits the page shows and keeps to, in one place (public_state's `limits`).
pub fn limits() -> serde_json::Value {
    serde_json::json!({
        "pets": model::LIMIT,
        "persona": model::PERSONA_MAX,
        "seeds": garden::SEED_MAX,
        "saplings": garden::SAPLING_MAX,
        "plants": garden::PLANT_MAX,
        "decor": garden::DECOR_MAX,
        "finds": garden::FIND_MAX,
        "giftEveryDays": garden::GIFT_EVERY_DAYS,
        "eventGiftEveryDays": garden::EVENT_GIFT_EVERY_DAYS,
        "packetEveryDays": garden::PACKET_EVERY_DAYS,
        "mementoLevel": garden::MEMENTO_LEVEL,
        "ornamentHooks": garden::ORNAMENT_HOOKS,
        "trees": discovery::TREE_YARD_MAX,
        "treeYoungMs": discovery::TREE_YOUNG_MS,
        "treeMatureMs": discovery::TREE_MATURE_MS,
        "digCooldownMs": discovery::DIG_COOLDOWN_MS,
        "digTtlMs": discovery::DIG_TTL_MS,
        "digHistory": discovery::DIG_HISTORY,
        "digOdds": {"empty": discovery::DIG_ODDS[0], "seed": discovery::DIG_ODDS[1], "sapling": discovery::DIG_ODDS[2], "common": discovery::DIG_ODDS[3], "uncommon": discovery::DIG_ODDS[4]},
        "bondLevels": bond::LEVELS,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_yard_holds_twelve_of_every_kind() {
        // One number to remember (docs/decisions/2026-11-20-twelve-of-each.md); the desktop shows
        // what the yard has, so it holds the same.
        let all = limits();
        for kind in ["pets", "plants", "trees", "decor", "finds"] {
            assert_eq!(all[kind], 12, "{kind}");
        }
        assert!(
            all.get("giftBox").is_none(),
            "gifts wait in the album without a limit of their own"
        );
    }

    #[test]
    fn days_between_counts_calendar_days_across_months_and_years() {
        assert_eq!(days_between("2026-10-29", "2026-10-31"), Some(2));
        assert_eq!(days_between("2026-12-31", "2027-01-02"), Some(2));
        assert_eq!(days_between("2028-02-28", "2028-03-01"), Some(2), "a leap year");
        assert_eq!(days_between("2026-11-03", "2026-11-01"), Some(-2));
        assert_eq!(days_between("soon", "2026-11-01"), None);
        assert_eq!(latest_day(0), "1970-01-01");
        assert_eq!(days_between("1970-01-01", &latest_day(400 * 86_400_000)), Some(400));
    }

    #[test]
    fn the_latest_day_on_earth_is_a_little_ahead_of_utc() {
        // 2026-10-10 00:00 UTC is already the 10th in UTC+14; 10:00 UTC makes it the 11th there.
        assert_eq!(latest_day(1_791_590_400_000), "2026-10-10");
        assert_eq!(latest_day(1_791_590_400_000 + 10 * 3_600_000), "2026-10-11");
        assert_eq!(latest_day(951_782_400_000), "2000-02-29", "a leap day");
        assert!(has_come("2026-10-11", 1_791_590_400_000 + 10 * 3_600_000));
        assert!(!has_come("2026-10-12", 1_791_590_400_000 + 10 * 3_600_000));
        assert!(!has_come("2026-13-01", u64::MAX / 4), "not a month");
    }

    #[test]
    fn days_saved_from_a_clock_set_ahead_are_forgotten_at_start() {
        let mut bonds = bond::Bonds::restore(
            Some(
                &serde_json::json!({"a": {"points": 9, "day": "2027-10-10", "today": 40, "patToday": 10, "timeToday": 12, "met": "2027-10-10"}, "b": {"points": 1, "day": "z", "today": 40}, "c": {"points": 1, "day": "2026-10-09", "today": 7, "met": "2026-10-01"}}),
            ),
            &["a".into(), "b".into(), "c".into()],
        );
        let mut garden = garden::Garden::restore(
            Some(&serde_json::json!({"giftDay": "2027-01-01", "giftWait": {"after": "2027-01-01", "dueAt": 5}})),
            0,
        );
        forget_days_after(&mut bonds, &mut garden, "2026-10-10");
        assert_eq!((bonds.0["a"].day.as_str(), bonds.0["a"].today), ("", 0));
        assert_eq!((bonds.0["a"].pat_today, bonds.0["a"].time_today), (0, 0));
        assert_eq!((bonds.0["b"].day.as_str(), bonds.0["b"].today), ("", 0));
        assert_eq!((bonds.0["c"].day.as_str(), bonds.0["c"].today), ("2026-10-09", 7));
        assert_eq!(bonds.0["a"].met, "");
        assert_eq!(bonds.0["c"].met, "2026-10-01");
        assert_eq!(garden.gift_day, "");
        assert_eq!(garden.gift_wait, None);
    }

    #[test]
    fn an_ornament_day_ahead_is_forgotten() {
        let mut bonds = bond::Bonds::restore(None, &[]);
        let mut garden = garden::Garden::restore(
            Some(&serde_json::json!({"ornamentDay": {"day": "2026-12-25", "count": 2}, "ornamentYear": 2026})),
            0,
        );
        forget_days_after(&mut bonds, &mut garden, "2026-12-25");
        assert_eq!(garden.ornament_day.day, "2026-12-25", "the day itself has come");
        forget_days_after(&mut bonds, &mut garden, "2026-12-20");
        assert_eq!(garden.ornament_day, garden::OrnamentDay::default());
        assert_eq!(garden.ornament_year, 2026, "what hangs stays");
    }

    #[test]
    fn a_wish_of_a_day_ahead_is_forgotten() {
        let mut bonds = bond::Bonds::restore(None, &[]);
        let wish =
            serde_json::json!({"day": "2026-12-25", "friend": "pip", "book": "fish", "kind": "carp", "since": 0});
        let mut garden = garden::Garden::restore(Some(&serde_json::json!({ "wish": wish })), 0);
        forget_days_after(&mut bonds, &mut garden, "2026-12-25");
        assert!(garden.wish.is_some(), "the day itself has come");
        forget_days_after(&mut bonds, &mut garden, "2026-12-20");
        assert!(garden.wish.is_none());
    }

    #[test]
    fn a_friend_or_a_thing_on_the_desktop_takes_one_of_five_sizes_by_its_id() {
        // The desktop's right-click menu (menu.rs size_choices) names the same five steps as the
        // yard's Size row (yard/resize.js): a friend in pixels, a gift, flower or tree as a scale.
        let mut miso = model::create_pet("white", &[]).unwrap();
        miso.id = "miso".into();
        let mut pets = vec![miso];
        let mut garden = garden::Garden::default();
        garden.decor.push(garden::Decor {
            id: "bench".into(),
            kind: "bench".into(),
            ..garden::Decor::default()
        });
        garden.seeds = 1;
        garden.plant("tulip", 0.5, 0.5, 1).unwrap();
        let tulip = garden.plants[0].id.clone();
        assert_eq!(size_step(&pets, &garden, "miso"), Some(2), "a new friend is Medium");
        assert_eq!(size_step(&pets, &garden, "bench"), Some(2));
        assert_eq!(size_step(&pets, &garden, "nobody"), None);

        resize(&mut pets, &mut garden, "miso", 4).unwrap();
        assert_eq!(pets[0].size, 192.0, "Huge is the settings' largest step");
        resize(&mut pets, &mut garden, "bench", 0).unwrap();
        assert_eq!(garden.decor[0].scale, Scale(0.5));
        resize(&mut pets, &mut garden, &tulip, 3).unwrap();
        assert_eq!(garden.plants[0].scale, Scale(1.25));
        assert_eq!(size_step(&pets, &garden, "miso"), Some(4));
        assert_eq!(size_step(&pets, &garden, "bench"), Some(0));
        assert_eq!(size_step(&pets, &garden, &tulip), Some(3));

        assert!(resize(&mut pets, &mut garden, "miso", 5).is_err(), "no step past Huge");
        assert!(resize(&mut pets, &mut garden, "nobody", 1).is_err());
        assert_eq!(pets[0].size, 192.0, "a refused step changes nothing");
    }
}
