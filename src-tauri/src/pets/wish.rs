//! A friend's wish: once a day one friend may wish for something the yard can give right then (a
//! fish from the lake, a bug in the air, a flower about to bloom). The page decides when and what,
//! by the yard's own rules (src/yard/wish-rules.js); this keeps the day's one wish and grants it at
//! most once, and only after the album counted one more of the kind than it held when the wish was
//! made, so nothing found before the wish answers it. A wish ends with its day.
//! Design: docs/design/2026-11-24-the-yard-plays-like-a-game.md (follow-up: a friend's wish).
use super::album::Album;
use super::content::catalog;
use super::garden::{Garden, is_day};
use crate::i18n;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Of 100 granted wishes, about so many also bring a gift (a roll under it).
pub const GIFT_ODDS: u8 = 35;
/// The longest friend id a saved wish keeps (ids are UUIDs; this only stops an edited file).
const FRIEND_MAX: usize = 64;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Wish {
    /// The page's local day it was made (YYYY-MM-DD); it ends with it.
    pub day: String,
    /// The friend who made it.
    pub friend: String,
    /// What it is for: an album book (fish, bug or flower) and the catalogue's id in it.
    pub book: String,
    pub kind: String,
    /// How many of the kind the album held when it was made.
    pub since: u32,
    #[serde(default, deserialize_with = "super::or_default")]
    pub granted: bool,
    /// Let go for its day: the person said it could not come true, or it could not any more (the
    /// page's wish.js). Still the day's one wish, and never granted.
    #[serde(
        default,
        deserialize_with = "super::or_default",
        skip_serializing_if = "std::ops::Not::not",
        rename = "letGo"
    )]
    pub let_go: bool,
    /// Its tag taken off for its day (the card's Hide for today, wish.js): still open, and still
    /// granted when it comes true.
    #[serde(
        default,
        deserialize_with = "super::or_default",
        skip_serializing_if = "std::ops::Not::not"
    )]
    pub hidden: bool,
}

/// Whether the catalogue has `kind` in the wishable `book`.
fn known(book: &str, kind: &str) -> bool {
    match book {
        "fish" => catalog().fish_max(kind).is_some(),
        "bug" => catalog().is_bug(kind),
        "flower" => catalog().is_flower(kind),
        _ => false,
    }
}

/// Whether `friend` could be a friend's id.
fn friend_id(friend: &str) -> bool {
    (1..=FRIEND_MAX).contains(&friend.len())
}

/// A wish as state.json has it: a day, a friend, and a kind the catalogue has in a wishable book.
pub fn restore(raw: Option<&Value>) -> Option<Wish> {
    let wish = serde_json::from_value::<Wish>(raw?.clone()).ok()?;
    (is_day(&wish.day) && friend_id(&wish.friend) && known(&wish.book, &wish.kind)).then_some(wish)
}

impl Garden {
    /// `friend` wishes for `kind` of `book` on the page's local `day`: one wish a day across friends,
    /// granted or not, and none for a day before the last (a clock set back). The page picks what
    /// the yard can give now; this checks only that the catalogue has it.
    pub fn make_wish(
        &mut self,
        album: &Album,
        friend: &str,
        book: &str,
        kind: &str,
        day: &str,
    ) -> Result<Wish, String> {
        let taken = self.wish.as_ref().is_some_and(|w| w.day.as_str() >= day);
        if !is_day(day) || !friend_id(friend) || !known(book, kind) || taken {
            return Err(i18n::t("error.bad_request"));
        }
        let wish = Wish {
            day: day.into(),
            friend: friend.into(),
            book: book.into(),
            kind: kind.into(),
            since: album.count(book, kind),
            granted: false,
            let_go: false,
            hidden: false,
        };
        self.wish = Some(wish.clone());
        Ok(wish)
    }

    /// The day's wish came true: still open on the page's local `day`, with the album holding more
    /// of its kind than when it was made. Returns the friend who made it; granted once.
    pub fn grant_wish(&mut self, album: &Album, day: &str) -> Result<String, String> {
        let wish = self
            .wish
            .as_mut()
            .filter(|w| w.day == day && !w.granted && !w.let_go && album.count(&w.book, &w.kind) > w.since)
            .ok_or_else(|| i18n::t("error.bad_request"))?;
        wish.granted = true;
        Ok(wish.friend.clone())
    }

    /// `friend`'s wish, while it is open on the page's local `day`: made then, not granted, not let go.
    pub fn open_wish(&self, friend: &str, day: &str) -> Option<&Wish> {
        self.wish
            .as_ref()
            .filter(|w| w.friend == friend && w.day == day && !w.granted && !w.let_go)
    }

    /// The day's wish is let go: still open on the page's local `day`. Returns the friend who made it.
    pub fn let_go_wish(&mut self, day: &str) -> Result<String, String> {
        let wish = self.open_today(day)?;
        wish.let_go = true;
        Ok(wish.friend.clone())
    }

    /// The day's wish keeps its tag off for the rest of the page's local `day`, still open. Returns
    /// the friend who made it.
    pub fn hide_wish(&mut self, day: &str) -> Result<String, String> {
        let wish = self.open_today(day)?;
        wish.hidden = true;
        Ok(wish.friend.clone())
    }

    // The wish still open on `day`, to change.
    fn open_today(&mut self, day: &str) -> Result<&mut Wish, String> {
        self.wish
            .as_mut()
            .filter(|w| w.day == day && !w.granted && !w.let_go)
            .ok_or_else(|| i18n::t("error.bad_request"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn album() -> Album {
        Album::restore(Some(&json!({"fish": {"carp": {"count": 2, "best": 30.0, "first": 1}}})))
    }

    #[test]
    fn a_friend_makes_one_wish_a_day_for_something_the_catalogue_has() {
        let mut g = Garden::default();
        let a = album();
        let wish = g.make_wish(&a, "pip", "fish", "carp", "2026-11-29").unwrap();
        assert_eq!(
            (
                wish.friend.as_str(),
                wish.book.as_str(),
                wish.kind.as_str(),
                wish.since,
                wish.granted
            ),
            ("pip", "fish", "carp", 2, false),
            "it remembers how many the album held"
        );
        assert_eq!(g.wish.as_ref(), Some(&wish));
        assert!(
            g.make_wish(&a, "miso", "bug", "firefly", "2026-11-29").is_err(),
            "one wish a day across friends"
        );
        assert!(
            g.make_wish(&a, "miso", "bug", "firefly", "2026-11-28").is_err(),
            "nor one for a day before it (a clock set back)"
        );
        let next = g.make_wish(&a, "miso", "flower", "tulip", "2026-11-30").unwrap();
        assert_eq!(
            (next.since, g.wish.as_ref().map(|w| w.friend.as_str())),
            (0, Some("miso"))
        );
        for (book, kind, day) in [
            ("fish", "firefly", "2026-12-01"),
            ("bug", "carp", "2026-12-01"),
            ("tree", "cherry", "2026-12-01"),
            ("flower", "nonsense", "2026-12-01"),
            ("fish", "carp", "soon"),
        ] {
            assert!(g.make_wish(&a, "pip", book, kind, day).is_err(), "{book} {kind} {day}");
        }
        assert!(
            g.make_wish(&a, "", "fish", "carp", "2026-12-01").is_err(),
            "a friend makes it"
        );
        assert_eq!(g.wish, Some(next), "a refused wish changes nothing");
    }

    #[test]
    fn a_wish_let_go_ends_for_its_day_and_is_never_granted() {
        let mut g = Garden::default();
        let mut a = album();
        g.make_wish(&a, "pip", "fish", "carp", "2026-11-29").unwrap();
        assert_eq!(g.open_wish("pip", "2026-11-29").map(|w| w.kind.as_str()), Some("carp"));
        assert!(g.open_wish("miso", "2026-11-29").is_none(), "only its own friend's");
        assert!(g.let_go_wish("2026-11-28").is_err(), "not another day's");
        assert_eq!(g.let_go_wish("2026-11-29").as_deref(), Ok("pip"));
        assert!(g.open_wish("pip", "2026-11-29").is_none(), "let go, it is not open");
        assert!(g.let_go_wish("2026-11-29").is_err(), "let go once");
        a.catch("fish", "carp", 20.0, 5).unwrap();
        assert!(
            g.grant_wish(&a, "2026-11-29").is_err(),
            "a catch after it grants nothing"
        );
        assert!(
            g.make_wish(&a, "miso", "bug", "firefly", "2026-11-29").is_err(),
            "still the day's one wish"
        );
        g.make_wish(&a, "pip", "fish", "carp", "2026-11-30").unwrap();
        a.catch("fish", "carp", 20.0, 6).unwrap();
        g.grant_wish(&a, "2026-11-30").unwrap();
        assert!(g.let_go_wish("2026-11-30").is_err(), "a wish come true is not let go");
    }

    #[test]
    fn a_wish_hidden_for_its_day_stays_open_and_still_comes_true() {
        let mut g = Garden::default();
        let mut a = album();
        g.make_wish(&a, "pip", "fish", "carp", "2026-11-29").unwrap();
        assert!(g.hide_wish("2026-11-28").is_err(), "not another day's");
        assert_eq!(g.hide_wish("2026-11-29").as_deref(), Ok("pip"));
        assert!(g.wish.as_ref().is_some_and(|w| w.hidden));
        assert!(g.open_wish("pip", "2026-11-29").is_some(), "hidden, it is still open");
        a.catch("fish", "carp", 20.0, 5).unwrap();
        assert!(g.grant_wish(&a, "2026-11-29").is_ok(), "and still comes true");
        assert!(g.hide_wish("2026-11-29").is_err(), "a wish come true is not hidden");
    }

    #[test]
    fn a_wish_comes_true_once_and_only_for_one_found_after_it() {
        let mut g = Garden::default();
        let mut a = album();
        g.make_wish(&a, "pip", "fish", "carp", "2026-11-29").unwrap();
        assert!(
            g.grant_wish(&a, "2026-11-29").is_err(),
            "the carp found before does not count"
        );
        a.catch("fish", "carp", 20.0, 5).unwrap();
        assert!(g.grant_wish(&a, "2026-11-30").is_err(), "it ends with its day");
        assert_eq!(g.grant_wish(&a, "2026-11-29").as_deref(), Ok("pip"));
        assert!(g.wish.as_ref().is_some_and(|w| w.granted));
        a.catch("fish", "carp", 21.0, 6).unwrap();
        assert!(g.grant_wish(&a, "2026-11-29").is_err(), "never twice");
        assert!(
            g.make_wish(&a, "miso", "bug", "firefly", "2026-11-29").is_err(),
            "a granted wish is still the day's one"
        );
        // A flower counts when it blooms (album.rs flowered).
        g.make_wish(&a, "miso", "flower", "tulip", "2026-11-30").unwrap();
        a.flowered("daffodil", 7);
        assert!(
            g.grant_wish(&a, "2026-11-30").is_err(),
            "another kind does not answer it"
        );
        a.flowered("tulip", 8);
        assert_eq!(g.grant_wish(&a, "2026-11-30").as_deref(), Ok("miso"));
        assert!(
            Garden::default().grant_wish(&a, "2026-11-30").is_err(),
            "no wish, nothing to grant"
        );
    }

    #[test]
    fn a_saved_wish_is_kept_when_it_makes_sense() {
        let raw = json!({"day": "2026-11-29", "friend": "pip", "book": "bug", "kind": "firefly", "since": 3, "granted": true});
        let wish = restore(Some(&raw)).unwrap();
        assert_eq!((wish.kind.as_str(), wish.since, wish.granted), ("firefly", 3, true));
        assert_eq!(serde_json::to_value(&wish).unwrap(), raw, "saved as it was read");
        let open = restore(Some(
            &json!({"day": "2026-11-29", "friend": "pip", "book": "fish", "kind": "carp", "since": 0}),
        ))
        .unwrap();
        assert!(!open.granted && !open.let_go);
        let gone = json!({"day": "2026-11-29", "friend": "pip", "book": "fish", "kind": "carp", "since": 0, "granted": false, "letGo": true});
        let wish = restore(Some(&gone)).unwrap();
        assert!(wish.let_go, "a wish let go stays let go after a restart");
        assert_eq!(serde_json::to_value(&wish).unwrap(), gone);
        let tucked = json!({"day": "2026-11-29", "friend": "pip", "book": "fish", "kind": "carp", "since": 0, "granted": false, "hidden": true});
        let wish = restore(Some(&tucked)).unwrap();
        assert!(wish.hidden, "a wish hidden stays hidden after a restart");
        assert_eq!(serde_json::to_value(&wish).unwrap(), tucked);
        for odd in [
            json!({"day": "soon", "friend": "pip", "book": "fish", "kind": "carp", "since": 0}),
            json!({"day": "2026-11-29", "friend": "", "book": "fish", "kind": "carp", "since": 0}),
            json!({"day": "2026-11-29", "friend": "pip", "book": "tree", "kind": "cherry", "since": 0}),
            json!({"day": "2026-11-29", "friend": "pip", "book": "fish", "kind": "dragon", "since": 0}),
            json!({"day": "2026-11-29", "friend": "x".repeat(65), "book": "fish", "kind": "carp", "since": 0}),
            json!("nonsense"),
        ] {
            assert_eq!(restore(Some(&odd)), None, "{odd}");
        }
        assert_eq!(restore(None), None);
        let g = Garden::restore(Some(&json!({"wish": raw})), 0);
        assert_eq!(
            g.wish.map(|w| w.friend),
            Some("pip".to_string()),
            "the garden keeps it across a restart"
        );
    }

    #[test]
    fn a_friend_who_leaves_takes_its_wish_along() {
        let mut g = Garden::default();
        g.make_wish(&album(), "pip", "fish", "carp", "2026-11-29").unwrap();
        g.forget_friend("miso");
        assert!(g.wish.is_some());
        g.forget_friend("pip");
        assert!(g.wish.is_none());
    }
}
