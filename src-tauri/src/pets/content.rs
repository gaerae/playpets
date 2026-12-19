//! What the yard is made of, as src/content/catalog.json has it: the page reads the same file, so a
//! flower, a gift, a fish or a bug is added in one place and both sides know it. Built into the app,
//! so the backend always holds the catalogue the page was shipped with. Here it decides what a seed
//! can grow into, which gift comes next, what the album believes was caught or gathered (a spring
//! shoot included), and when a plant has flowered; and, from src/content/events.json, which seasonal
//! event's gifts a day may bring. How to add to the yard: docs/how-to/add-to-the-yard.md.
use serde::Deserialize;
use std::sync::OnceLock;

#[derive(Deserialize)]
struct Kind {
    id: String,
    /// The seasonal event it comes only during (events.json), if any.
    #[serde(default)]
    event: Option<String>,
    /// A gift the friends never bring: it is built in the yard (the snowman), so neither the
    /// everyday rotation nor an event's order holds it.
    #[serde(default)]
    built: bool,
    /// A gift that hangs from its hook (the chime): on the desktop, set down at a screen's top, it
    /// hangs from that edge (desktop/overlay.rs set_down).
    #[serde(default)]
    hangs: bool,
    /// What a built gift can wear, in the order it is drawn (the snowman's scarf, nose and hat).
    #[serde(default)]
    dress: Vec<DressPart>,
    /// A gift drawn during part of the year ("christmas"), and also in its `seasons` when it has
    /// them; put away, it waits in the box.
    #[serde(default)]
    shown: Option<String>,
    /// A gift drawn while the yard shows one of these seasons; with `shown`, either one is enough
    /// (only gift methods read it).
    #[serde(default)]
    seasons: Vec<String>,
    #[serde(default = "one")]
    weight: u32,
    #[serde(default)]
    affinity: Affinity,
    /// A gift's footprint, [width, height] in catalogue units; a flower's bloom drawing, when it is
    /// not the 40 × 54 most are drawn at.
    #[serde(default)]
    size: Option<[f64; 2]>,
    /// A planted tree's stages, each with the size it is drawn at when its own differs.
    #[serde(default)]
    stages: Vec<SizedStage>,
    /// How much taller a flower, or a tree, stands than others once grown.
    #[serde(default)]
    stature: Option<f64>,
    /// A flower's planted patch, what it blooms as unless set to one bloom.
    #[serde(default)]
    patch: Option<Patch>,
    /// Where a gift's drawing, or a flower's in bloom, ends, as a share of its height from the top.
    #[serde(default)]
    foot: Option<f64>,
    /// "on": friends stand on it (a bench, a swing), rather than beside it.
    #[serde(default)]
    stand: Option<String>,
    /// A find out's album book ("fish", "bug", "treasure", "track"): what it holds, one at a time.
    #[serde(default)]
    holds: Option<String>,
    /// A find out whose kinds come out once each, when the album has found one this many times
    /// (a footprint animal, once followed until it turned to look).
    #[serde(default, rename = "onceAfter")]
    once_after: Option<u32>,
    /// A find out's size by what it holds: [[cm, scale], [cm, scale]], the shortest and longest
    /// ends of a log scale (find_scale).
    #[serde(default)]
    grow: Option<[[f64; 2]; 2]>,
    /// A Medium friend's drawn height in pixels at full size, head to feet: a find that stands
    /// (Treasure::stands) is drawn up to its foot that share of it (find_scale).
    #[serde(default, rename = "friendHeight")]
    friend_height: Option<f64>,
    /// A bug's length in cm, as it is drawn (a butterfly's wingspan), which sizes it out of the album.
    #[serde(default)]
    length: Option<f64>,
}
/// A flower's planted patch: its drawing's size in catalogue units, and where its grass ends as a
/// share of its height from the top.
#[derive(Deserialize)]
struct Patch {
    size: [f64; 2],
    #[serde(default)]
    foot: Option<f64>,
}
#[derive(Deserialize)]
struct SizedStage {
    #[serde(default)]
    size: Option<[f64; 2]>,
}
#[derive(Deserialize)]
struct DressPart {
    id: String,
}
#[derive(Deserialize)]
struct Event {
    id: String,
    /// Its first and last day, month-day north of the equator ("04-01").
    from: String,
    to: String,
    /// Fixed to the calendar (the new year): not six months later south of the equator.
    #[serde(default)]
    fixed: bool,
    /// Dates of its own south of the equator, where six months on would fall under a fixed event.
    south: Option<Dates>,
    /// The days its sack comes (garden.rs sack): every gift of its own not yet received at once.
    sack: Option<Dates>,
}
#[derive(Deserialize)]
struct Dates {
    from: String,
    to: String,
}
#[derive(Deserialize)]
struct Events {
    events: Vec<Event>,
}
#[derive(Deserialize)]
struct Fish {
    id: String,
    /// The shortest and longest it grows, in cm.
    size: [f64; 2],
}
#[derive(Deserialize)]
struct Stage {
    #[serde(default)]
    name: String,
    /// When the stage begins, in minutes from planting.
    minutes: u64,
}
#[derive(Deserialize)]
struct Garden {
    stages: Vec<Stage>,
}

#[derive(Deserialize)]
struct Treasure {
    id: String,
    /// Its length in cm, which sizes it out of the album.
    #[serde(default)]
    length: Option<f64>,
    /// How tall it stands set out, as a share of a friend's drawn height beside it, instead of by
    /// its length: a dress or a cake, which the length's scale draws no taller than a toy robot.
    #[serde(default)]
    stands: Option<f64>,
    rarity: String,
    #[serde(default = "one")]
    weight: u32,
    #[serde(default)]
    affinity: Affinity,
}
fn one() -> u32 {
    1
}

/// A winter animal that leaves prints; the finds are the treasures it leans a dig toward.
#[derive(Deserialize)]
pub struct Track {
    pub id: String,
    /// The animal's length in cm, which sizes it out of the album.
    #[serde(default)]
    pub length: Option<f64>,
    #[serde(default)]
    pub finds: Vec<String>,
}

/// How many times likelier a find an animal leans to is, at the end of its trail. Eight shows the
/// leaning without making the other finds rare; it was six until the ten wedding keepsakes made the
/// common book 31 kinds, and seven until the dresses made it 34, where seven left a
/// trail's two finds about a third of it.
pub const TRAIL_LEAN: u64 = 8;

/// How much bigger a gift's box is drawn than its catalogue footprint, beside a friend in the yard
/// (src/yard/props.js giftSize) and on the desktop (desktop/items.rs DECOR_SCALE).
pub const GIFT_SCALE: f64 = 1.05;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DiscoveryContext {
    pub season: String,
    pub weather: String,
    /// The dig is at the rainbow's end the page shows after rain (rainbow-end.js).
    #[serde(default)]
    pub rainbow: bool,
    /// The dig is where a friend followed this animal's prints to (trails.js); winter only.
    #[serde(default)]
    pub trail: Option<String>,
}
impl DiscoveryContext {
    pub fn valid(&self) -> bool {
        matches!(self.season.as_str(), "spring" | "summer" | "autumn" | "winter")
            && matches!(self.weather.as_str(), "clear" | "rain" | "snow")
            && self
                .trail
                .as_deref()
                .is_none_or(|trail| self.season == "winter" && catalog().is_track(trail))
    }
}

/// The shipped places with soil, where a find's liking for a place counts; a test ties it to worlds.json.
const AFFINITY_PLACES: &[&str] = &["woodland", "courtyard", "lakeside"];

#[derive(Deserialize, Default)]
struct Affinity {
    #[serde(default)]
    seasons: Vec<String>,
    #[serde(default)]
    weather: Vec<String>,
    #[serde(default)]
    places: Vec<String>,
}
impl Affinity {
    fn multiplier(&self, context: Option<&DiscoveryContext>, world: &str) -> u64 {
        let Some(context) = context else { return 1 };
        let season = self.seasons.iter().any(|season| season == &context.season);
        let weather = self.weather.iter().any(|weather| weather == &context.weather);
        let place = AFFINITY_PLACES.contains(&world) && self.places.iter().any(|place| place == world);
        (if season { 2 } else { 1 }) * (if weather { 2 } else { 1 }) * (if place { 2 } else { 1 })
    }
}

fn weighted_id<'a>(pool: impl Iterator<Item = (&'a str, u64)>, roll: u64) -> Option<&'a str> {
    let pool: Vec<_> = pool.collect();
    let total: u64 = pool.iter().map(|(_, weight)| *weight).sum();
    if total == 0 {
        return None;
    }
    let mut choice = roll % total;
    for (id, weight) in pool {
        if choice < weight {
            return Some(id);
        }
        choice -= weight;
    }
    None
}

#[derive(Deserialize)]
pub struct Catalog {
    garden: Garden,
    flowers: Vec<Kind>,
    gifts: Vec<Kind>,
    /// A find from the album out on its own (a fish, a bug, a treasure): set out as a gift is, but
    /// made from an album card, never brought (docs/design/2026-11-19-album-finds-out.md).
    #[serde(default, rename = "findsOut")]
    finds_out: Vec<Kind>,
    fish: Vec<Fish>,
    bugs: Vec<Kind>,
    #[serde(default)]
    trees: Vec<Kind>,
    #[serde(default)]
    treasures: Vec<Treasure>,
    #[serde(default)]
    pub tracks: Vec<Track>,
    #[serde(default)]
    shoots: Vec<Kind>,
    /// A planted tree's drawn size at each stage, when its stage names none.
    #[serde(default, rename = "treeSizes")]
    tree_sizes: Vec<[f64; 2]>,
}

fn events() -> &'static Events {
    static EVENTS: OnceLock<Events> = OnceLock::new();
    EVENTS.get_or_init(|| {
        serde_json::from_str(include_str!("../../../src/content/events.json")).expect("src/content/events.json")
    })
}

/// A month-day ("04-01" or the end of a date "2026-04-01") as a number, 401.
fn month_day(text: &str) -> Option<u32> {
    let mut parts = text.rsplitn(3, '-');
    let d: u32 = parts.next()?.parse().ok()?;
    let m: u32 = parts.next()?.parse().ok()?;
    ((1..=12).contains(&m) && (1..=31).contains(&d)).then_some(m * 100 + d)
}
fn within(md: u32, from: u32, to: u32) -> bool {
    if from <= to {
        md >= from && md <= to
    } else {
        md >= from || md <= to
    }
}
/// Six months on, as the events come south of the equator, kept inside the month it lands in
/// (August 31 is the last of February: the 28th as a first day, so no year loses it, the 29th as
/// a last). The same rule as src/yard/events.js.
fn later(md: u32, last: bool) -> u32 {
    let month = (md / 100 + 5) % 12 + 1;
    let days = match month {
        2 if last => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    };
    month * 100 + (md % 100).min(days)
}

/// The gifts a seasonal event brings, in the order they come, if the event is on that day (the
/// page's local date, north or south of the equator, which the page knows and the backend does
/// not); none when it is not on.
pub fn event_gifts(event: &str, day: &str) -> Vec<&'static str> {
    let on = || {
        let e = events().events.iter().find(|e| e.id == event)?;
        let (md, from, to) = (month_day(day)?, month_day(&e.from)?, month_day(&e.to)?);
        let south = match &e.south {
            Some(s) => within(md, month_day(&s.from)?, month_day(&s.to)?),
            None => !e.fixed && within(md, later(from, false), later(to, true)),
        };
        Some(within(md, from, to) || south)
    };
    if on() == Some(true) {
        catalog().event_gifts(event)
    } else {
        Vec::new()
    }
}

/// The gifts an event's sack brings on `day` (garden.rs sack): all of its own, when the event is on
/// and the day is in its sack's days; none otherwise.
pub fn sack_gifts(event: &str, day: &str) -> Vec<&'static str> {
    let in_sack = || {
        let sack = events().events.iter().find(|e| e.id == event)?.sack.as_ref()?;
        Some(within(month_day(day)?, month_day(&sack.from)?, month_day(&sack.to)?))
    };
    if in_sack() == Some(true) {
        event_gifts(event, day)
    } else {
        Vec::new()
    }
}

/// The catalogue the app was built with.
pub fn catalog() -> &'static Catalog {
    static CATALOG: OnceLock<Catalog> = OnceLock::new();
    CATALOG.get_or_init(|| {
        serde_json::from_str(include_str!("../../../src/content/catalog.json")).expect("src/content/catalog.json")
    })
}

impl Catalog {
    pub fn tree(&self, choice: u64, context: Option<&DiscoveryContext>, world: &str) -> Option<&str> {
        weighted_id(
            self.trees.iter().map(|kind| {
                (
                    kind.id.as_str(),
                    u64::from(kind.weight) * kind.affinity.multiplier(context, world),
                )
            }),
            choice,
        )
    }
    /// A tree by weight among those `room` lets in: a packet's sapling, of a kind with room left.
    pub fn tree_with_room(&self, choice: u64, room: impl Fn(&str) -> bool) -> Option<&str> {
        weighted_id(
            self.trees
                .iter()
                .filter(|kind| room(&kind.id))
                .map(|kind| (kind.id.as_str(), u64::from(kind.weight))),
            choice,
        )
    }
    pub fn is_tree(&self, id: &str) -> bool {
        self.trees.iter().any(|kind| kind.id == id)
    }
    /// A planted tree's drawn size at `stage` (0 to 2), before the yard's zoom.
    pub fn tree_size(&self, id: &str, stage: usize) -> Option<(f64, f64)> {
        let kind = self.trees.iter().find(|k| k.id == id)?;
        let own = kind.stages.get(stage).and_then(|s| s.size);
        let [w, h] = own.or_else(|| self.tree_sizes.get(stage).copied())?;
        // As tall as its kind grows (src/yard/catalog.js treeSize): a seedling as any other, a
        // young tree halfway there.
        let grown = [0.0, 0.5, 1.0].get(stage).copied().unwrap_or(1.0);
        let k = 1.0 + (kind.stature.unwrap_or(1.0) - 1.0) * grown;
        Some((w * k, h * k))
    }
    /// How much taller a flower stands `age_ms` after it was planted: its stature once it buds
    /// (src/yard/growth.js plantLook `tall`), as tall as the others before.
    pub fn stature_at(&self, id: &str, age_ms: u64) -> f64 {
        let bud = self
            .garden
            .stages
            .iter()
            .find(|s| s.name == "bud")
            .map_or(0, |s| s.minutes * 60 * 1000);
        if age_ms >= bud { self.stature(id) } else { 1.0 }
    }
    /// How much taller a grown flower stands (1 for most).
    pub fn stature(&self, id: &str) -> f64 {
        self.flowers
            .iter()
            .find(|k| k.id == id)
            .and_then(|k| k.stature)
            .unwrap_or(1.0)
    }
    pub fn is_uncommon_treasure(&self, id: &str) -> bool {
        self.treasures
            .iter()
            .any(|kind| kind.id == id && kind.rarity == "uncommon")
    }
    pub fn treasure(&self, rarity: &str, roll: u64, context: Option<&DiscoveryContext>, world: &str) -> Option<&str> {
        weighted_id(
            self.treasures.iter().filter(|kind| kind.rarity == rarity).map(|kind| {
                let lean = if self.leans_to(context, &kind.id) {
                    TRAIL_LEAN
                } else {
                    1
                };
                (
                    kind.id.as_str(),
                    u64::from(kind.weight) * kind.affinity.multiplier(context, world) * lean,
                )
            }),
            roll,
        )
    }

    /// Whether this is an animal that leaves prints.
    pub fn is_track(&self, id: &str) -> bool {
        self.tracks.iter().any(|track| track.id == id)
    }
    /// Whether this is a spring shoot a friend can dig up.
    pub fn is_shoot(&self, id: &str) -> bool {
        self.shoots.iter().any(|kind| kind.id == id)
    }
    /// Whether the dig's trail animal lists this treasure among its finds.
    fn leans_to(&self, context: Option<&DiscoveryContext>, treasure: &str) -> bool {
        let Some(trail) = context.and_then(|c| c.trail.as_deref()) else {
            return false;
        };
        self.tracks
            .iter()
            .any(|track| track.id == trail && track.finds.iter().any(|find| find == treasure))
    }

    /// Whether a seed can grow into this flower.
    pub fn is_flower(&self, id: &str) -> bool {
        self.flowers.iter().any(|k| k.id == id)
    }
    /// The gifts that come on any day, in the order the first ones come (not an event's own, and
    /// not the ones built in the yard).
    pub fn gifts(&self) -> Vec<&str> {
        self.gifts
            .iter()
            .filter(|k| k.event.is_none() && !k.built)
            .map(|k| k.id.as_str())
            .collect()
    }
    /// The gifts an event brings, in catalogue order (the ones marked with it).
    pub fn event_gifts(&self, event: &str) -> Vec<&str> {
        self.gifts
            .iter()
            .filter(|k| !k.built && k.event.as_deref() == Some(event))
            .map(|k| k.id.as_str())
            .collect()
    }
    /// Whether putting this gift away keeps it waiting in the album (a gift shown only at a time of year).
    pub fn kept_in_box(&self, id: &str) -> bool {
        self.gifts.iter().any(|k| k.id == id && k.shown.is_some())
    }
    /// Whether this gift is drawn only part of the year (a time of year or a season): the desktop
    /// leaves these out until the yard says which are hidden (desktop/items.rs).
    pub fn comes_and_goes(&self, id: &str) -> bool {
        self.decor_kind(id)
            .is_some_and(|k| k.shown.is_some() || !k.seasons.is_empty())
    }
    /// A gift or a find out, as the yard sets either out.
    fn decor_kind(&self, id: &str) -> Option<&Kind> {
        self.gifts.iter().chain(&self.finds_out).find(|k| k.id == id)
    }
    /// Whether the yard can hold this: a gift or a find out.
    pub fn is_decor(&self, id: &str) -> bool {
        self.decor_kind(id).is_some()
    }
    /// The kind a find from this album book comes out as.
    pub fn find_out_for(&self, book: &str) -> Option<&str> {
        let k = self.finds_out.iter().find(|k| k.holds.as_deref() == Some(book))?;
        Some(k.id.as_str())
    }
    /// The album book a find out holds from; None for a gift.
    pub fn book_of(&self, id: &str) -> Option<&str> {
        self.finds_out.iter().find(|k| k.id == id)?.holds.as_deref()
    }
    /// For a book whose kinds come out once each: how many times the album must have found one.
    pub fn once_after(&self, book: &str) -> Option<u32> {
        self.finds_out
            .iter()
            .find(|k| k.holds.as_deref() == Some(book))?
            .once_after
    }
    /// Whether this album book has this kind, as a find out can hold it.
    pub fn holds(&self, book: &str, id: &str) -> bool {
        match book {
            "fish" => self.fish_max(id).is_some(),
            "bug" => self.is_bug(id),
            "treasure" => self.treasures.iter().any(|t| t.id == id),
            "track" => self.is_track(id),
            _ => false,
        }
    }
    /// A gift's footprint, [width, height] in catalogue units (the yard's, before its zoom).
    pub fn gift_size(&self, id: &str) -> Option<(f64, f64)> {
        let [w, h] = self.decor_kind(id)?.size?;
        Some((w, h))
    }
    /// Where a gift's drawing ends, as a share of its box's height from the top (1 at its edge).
    pub fn gift_foot(&self, id: &str) -> f64 {
        self.decor_kind(id).and_then(|k| k.foot).unwrap_or(1.0)
    }
    /// A flower's planted patch, if it has one: its size in catalogue units, and where its grass
    /// ends as a share of its height from the top.
    pub fn patch(&self, id: &str) -> Option<((f64, f64), f64)> {
        let patch = self.flowers.iter().find(|k| k.id == id)?.patch.as_ref()?;
        Some(((patch.size[0], patch.size[1]), patch.foot.unwrap_or(1.0)))
    }
    /// A flower's bloom drawing, [width, height] in catalogue units, when it is not the usual 40 × 54.
    pub fn bloom_size(&self, id: &str) -> Option<(f64, f64)> {
        self.flowers
            .iter()
            .find(|k| k.id == id)
            .and_then(|k| k.size)
            .map(|[w, h]| (w, h))
    }
    /// Where a flower's stem ends in its bloom's drawing, as a share of its height from the top.
    pub fn bloom_foot(&self, id: &str) -> f64 {
        self.flowers
            .iter()
            .find(|k| k.id == id)
            .and_then(|k| k.foot)
            .unwrap_or(1.0)
    }
    /// Whether friends stand on this gift (a bench, a swing, a blanket) rather than beside it.
    pub fn stood_on(&self, id: &str) -> bool {
        self.decor_kind(id).is_some_and(|k| k.stand.as_deref() == Some("on"))
    }
    /// Whether this gift hangs from the top of a screen when set down there.
    pub fn hangs(&self, id: &str) -> bool {
        self.decor_kind(id).is_some_and(|k| k.hangs)
    }
    /// Whether this gift is built in the yard, not brought by a friend (the snowman).
    pub fn is_built(&self, id: &str) -> bool {
        self.gifts.iter().any(|k| k.id == id && k.built)
    }
    /// What a gift can wear, in drawing order; nothing for a kind that wears nothing.
    pub fn dress_of(&self, id: &str) -> Vec<&str> {
        self.gifts
            .iter()
            .filter(|k| k.id == id)
            .flat_map(|k| k.dress.iter().map(|p| p.id.as_str()))
            .collect()
    }
    /// Whether friends can bring this as a gift.
    pub fn is_gift(&self, id: &str) -> bool {
        self.gifts.iter().any(|k| k.id == id)
    }
    /// The longest a fish of this kind grows (cm), or None for a fish there is not.
    pub fn fish_max(&self, id: &str) -> Option<f64> {
        self.fish.iter().find(|f| f.id == id).map(|f| f.size[1])
    }
    /// The length in cm of a find from this album book, as it sizes the find out: a fish's longest.
    fn length_of(&self, book: &str, id: &str) -> Option<f64> {
        match book {
            "fish" => self.fish_max(id),
            "bug" => self.bugs.iter().find(|k| k.id == id)?.length,
            "treasure" => self.treasures.iter().find(|t| t.id == id)?.length,
            "track" => self.tracks.iter().find(|t| t.id == id)?.length,
            _ => None,
        }
    }
    /// How much bigger than its book's box a find out is drawn: by the length of what it holds, on
    /// a log scale between the two [cm, scale] ends of the find out's `grow` (a killifish's 4 cm at
    /// 0.7 to a sturgeon's 150 cm at 1.45); 1 for a gift or a find with no length. A treasure that
    /// stands is drawn up to its foot that share of the find out's `friendHeight` instead, a gift's
    /// box being drawn GIFT_SCALE its size. The page draws it the same (find-out.js findScale).
    pub fn find_scale(&self, kind: &str, holds: &[String]) -> f64 {
        let Some(out) = self.finds_out.iter().find(|k| k.id == kind) else {
            return 1.0;
        };
        let stands = holds
            .first()
            .filter(|_| out.holds.as_deref() == Some("treasure"))
            .and_then(|id| self.treasures.iter().find(|t| &t.id == id)?.stands);
        if let (Some(share), Some(friend), Some([_, h])) = (stands, out.friend_height, out.size) {
            return share * friend / (h * GIFT_SCALE * out.foot.unwrap_or(1.0));
        }
        let (Some([[short, smallest], [long, biggest]]), Some(book), Some(id)) =
            (out.grow, out.holds.as_deref(), holds.first())
        else {
            return 1.0;
        };
        self.length_of(book, id).map_or(1.0, |cm| {
            let at = ((cm.ln() - short.ln()) / (long.ln() - short.ln())).clamp(0.0, 1.0);
            smallest + (biggest - smallest) * at
        })
    }
    /// Whether this bug flies over the yard.
    pub fn is_bug(&self, id: &str) -> bool {
        self.bugs.iter().any(|k| k.id == id)
    }
    /// How long a seed takes to flower: when the last stage begins.
    pub fn bloom_after_ms(&self) -> u64 {
        self.garden.stages.last().map_or(0, |s| s.minutes * 60 * 1000)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // The album keeps KINDS_MAX kinds a book and refuses a new one past it, as a sign of a file
    // gone wrong; a book the catalogue grows to that size would refuse real finds. Half leaves
    // room for the books to keep growing between releases.
    #[test]
    fn every_album_book_has_room_to_grow_under_the_albums_cap() {
        let c = catalog();
        let books = [
            ("flowers", c.flowers.len()),
            ("gifts", c.gifts.len()),
            ("fish", c.fish.len()),
            ("bugs", c.bugs.len()),
            ("trees", c.trees.len()),
            ("treasures", c.treasures.len()),
            ("tracks", c.tracks.len()),
            ("shoots", c.shoots.len()),
        ];
        for (book, count) in books {
            assert!(count > 0, "{book}");
            assert!(count <= super::super::album::KINDS_MAX / 2, "{book}: {count} kinds");
        }
    }

    #[test]
    fn each_album_book_with_finds_out_has_one_kind_for_them_and_none_is_a_gift() {
        let c = catalog();
        for (book, kind) in [
            ("fish", "fish_out"),
            ("bug", "bug_out"),
            ("treasure", "treasure_out"),
            ("track", "track_out"),
        ] {
            assert_eq!(c.find_out_for(book), Some(kind), "{book}");
            assert_eq!(c.book_of(kind), Some(book), "{kind}");
            assert!(c.is_decor(kind) && !c.is_gift(kind), "{kind}");
            assert!(!c.gifts().contains(&kind), "{kind} is not brought");
            assert!(c.gift_size(kind).is_some(), "{kind} has a size");
        }
        assert_eq!(c.find_out_for("flower"), None, "a flower comes out of its own card");
        assert_eq!(c.find_out_for("gift"), None);
        assert_eq!(c.book_of("bench"), None);
        assert!(c.is_decor("bench"));
        assert!(c.holds("fish", "crucian") && c.holds("bug", "firefly"));
        assert!(c.holds("treasure", "quartz") && !c.holds("flower", "tulip"));
        assert!(c.holds("track", "fox") && !c.holds("track", "dragon") && !c.holds("track", "quartz"));
        // A footprint animal comes out once, after its third follow; the others as often as found.
        assert_eq!((c.once_after("track"), c.once_after("fish")), (Some(3), None));
        assert!(!c.holds("fish", "firefly") && !c.holds("gift", "bench") && !c.holds("flower", "nothing"));
    }

    // A find out is drawn by its length: a fish from a killifish (4 cm at most) to a sturgeon
    // (150 cm), and each other book on its own scale, on a log scale, the same as the page
    // (find-out.js findScale).
    #[test]
    fn a_find_out_is_sized_by_its_length_on_its_books_scale() {
        let c = catalog();
        let scale = |kind: &str, id: &str| c.find_scale(kind, &[id.to_string()]);
        assert_eq!(scale("fish_out", "killifish"), 0.7);
        assert_eq!(scale("fish_out", "sturgeon"), 1.45);
        let goldfish = scale("fish_out", "goldfish");
        assert!(goldfish > 0.9 && goldfish < 1.05, "{goldfish}");
        assert!(scale("fish_out", "minnow") < scale("fish_out", "carp"));
        // The other books by their own lengths, on their own scales, as the page has them
        // (tests/finds-come-alive.test.mjs).
        assert_eq!(scale("bug_out", "ladybug"), 0.55);
        assert!(scale("bug_out", "firefly") < scale("bug_out", "swallowtail"));
        assert_eq!(scale("treasure_out", "freshwater_pearl"), 1.15);
        assert_eq!(scale("track_out", "water_deer"), 1.3);
        assert!(scale("track_out", "sparrow") < scale("track_out", "cat"));
        assert_eq!(scale("bug_out", "no-such-bug"), 1.0);
        assert_eq!(scale("bench", "crucian"), 1.0);
        assert_eq!(c.find_scale("fish_out", &[]), 1.0);
        assert_eq!(scale("fish_out", "no-such-fish"), 1.0);
    }

    // A keepsake that stands (a wedding dress, a cake, a bouquet, the shoes) is drawn up to its foot
    // that share of a friend's drawn height, as the page draws it beside one in the yard
    // (find-out.js findScale; tests/finds-come-alive.test.mjs measures the paintings); the rest keep
    // their length's scale.
    #[test]
    fn a_keepsake_that_stands_is_sized_by_a_friends_height() {
        let c = catalog();
        let scale = |id: &str| c.find_scale("treasure_out", &[id.to_string()]);
        let (_, box_h) = c.gift_size("treasure_out").unwrap();
        // A friend about 110 px tall (the page's test measures the built-in friends).
        assert_eq!(
            c.finds_out
                .iter()
                .find(|k| k.id == "treasure_out")
                .unwrap()
                .friend_height,
            Some(110.0)
        );
        let tall = |id: &str| box_h * GIFT_SCALE * scale(id) * c.gift_foot("treasure_out") / 110.0;
        for dress in [
            "wedding_dress",
            "pearl_lace_gown",
            "off_shoulder_gown",
            "cape_veil_gown",
        ] {
            assert!((tall(dress) - 1.2).abs() < 1e-9, "{dress}: {}", tall(dress));
        }
        assert!(
            (tall("wedding_tuxedo") - 1.25).abs() < 1e-9,
            "{}",
            tall("wedding_tuxedo")
        );
        assert!((tall("wedding_cake") - 0.9).abs() < 1e-9);
        assert!(tall("wedding_cake") > tall("bridal_bouquet") && tall("bridal_bouquet") > tall("satin_heels"));
        assert_eq!(scale("freshwater_pearl"), 1.15);
        assert!((scale("toy_robot") - (1.15 + 0.55 * (10f64.ln() / 12f64.ln()))).abs() < 1e-12);
        assert!(
            scale("wedding_rings") < scale("toy_robot"),
            "the rings keep their length"
        );
    }

    #[test]
    fn the_chime_the_hanging_pot_and_the_mobile_hang_and_nothing_else_does() {
        for kind in ["windchime", "hanging_pot", "mobile"] {
            assert!(catalog().hangs(kind), "{kind}");
            assert!(catalog().is_gift(kind), "{kind} is brought");
        }
        for other in ["lantern", "pinwheel", "bench", "fish_out", "missing"] {
            assert!(!catalog().hangs(other), "{other}");
        }
    }

    #[test]
    fn friends_stand_on_the_seats_and_beside_the_rest() {
        for seat in ["bench", "swing", "hammock", "stump", "picnic"] {
            assert!(catalog().stood_on(seat), "{seat}");
        }
        for other in ["lantern", "pinwheel", "missing"] {
            assert!(!catalog().stood_on(other), "{other}");
        }
    }

    #[test]
    fn affinity_places_are_the_shipped_places_with_soil() {
        let worlds: serde_json::Value =
            serde_json::from_str(include_str!("../../../src/content/worlds.json")).expect("src/content/worlds.json");
        // As the page's worldHasSoil reads it: soil if the place says so, else wherever there is a sky.
        let with_soil: Vec<&str> = worlds
            .as_array()
            .expect("a list of places")
            .iter()
            .filter(|world| {
                let can = &world["capabilities"];
                can["soil"].as_bool().unwrap_or(can["sky"].as_bool() != Some(false))
            })
            .map(|world| world["id"].as_str().expect("an id"))
            .collect();
        assert_eq!(AFFINITY_PLACES, with_soil.as_slice());
        let catalog: serde_json::Value =
            serde_json::from_str(include_str!("../../../src/content/catalog.json")).expect("src/content/catalog.json");
        let mut liked = Vec::new();
        fn places<'a>(value: &'a serde_json::Value, liked: &mut Vec<&'a str>) {
            match value {
                serde_json::Value::Object(map) => {
                    if let Some(list) = map.get("affinity").and_then(|a| a["places"].as_array()) {
                        liked.extend(list.iter().filter_map(|place| place.as_str()));
                    }
                    map.values().for_each(|inner| places(inner, liked));
                }
                serde_json::Value::Array(list) => list.iter().for_each(|inner| places(inner, liked)),
                _ => {}
            }
        }
        places(&catalog, &mut liked);
        assert!(!liked.is_empty(), "some finds like a place");
        for place in liked {
            assert!(AFFINITY_PLACES.contains(&place), "{place} is a place with soil");
        }
    }

    fn trail_context(season: &str, weather: &str, trail: Option<&str>) -> DiscoveryContext {
        DiscoveryContext {
            season: season.into(),
            weather: weather.into(),
            rainbow: false,
            trail: trail.map(Into::into),
        }
    }

    #[test]
    fn a_trail_context_is_valid_only_in_winter_for_a_known_animal() {
        assert!(trail_context("winter", "clear", Some("fox")).valid());
        assert!(trail_context("summer", "clear", None).valid());
        assert!(!trail_context("summer", "clear", Some("fox")).valid());
        assert!(!trail_context("winter", "snow", Some("dragon")).valid());
        let older: DiscoveryContext =
            serde_json::from_value(serde_json::json!({"season":"winter","weather":"clear","rainbow":false})).unwrap();
        assert!(older.trail.is_none());
    }

    #[test]
    fn a_trail_leans_to_its_animals_finds() {
        let c = catalog();
        let share = |rarity: &str, trail: Option<&str>, kinds: &[&str]| {
            let context = trail_context("winter", "clear", trail);
            (0..1000)
                .filter(|roll| {
                    c.treasure(rarity, *roll, Some(&context), "woodland")
                        .is_some_and(|id| kinds.contains(&id))
                })
                .count()
        };
        // Eight times the weight turns about 7% into about 38% of the common finds (34 kinds).
        assert!(share("common", Some("squirrel"), &["pinecone", "acorn_teacup"]) > 350);
        assert!(share("common", None, &["pinecone", "acorn_teacup"]) < 250);
        assert!(share("uncommon", Some("magpie"), &["star_fragment", "quartz", "tiny_crown"]) > 700);
        for track in &c.tracks {
            assert!(!track.finds.is_empty(), "{}", track.id);
            for find in &track.finds {
                assert!(c.treasures.iter().any(|t| &t.id == find), "{find}");
            }
            assert!(
                track
                    .finds
                    .iter()
                    .any(|find| c.treasures.iter().any(|t| &t.id == find && t.rarity == "common")),
                "{} has no common find",
                track.id
            );
        }
    }

    #[test]
    fn the_snowman_is_built_and_dressed_from_the_catalogue() {
        let c = catalog();
        assert!(c.is_built("snowman") && !c.is_built("bench") && !c.is_built("nothing"));
        assert_eq!(c.dress_of("snowman"), ["scarf", "nose", "hat"]);
        assert!(c.dress_of("bench").is_empty() && c.dress_of("nothing").is_empty());
    }

    #[test]
    fn every_gift_has_the_footprint_the_desktop_draws_it_by() {
        let c = catalog();
        assert_eq!(c.gift_size("bench"), Some((144.0, 115.2)));
        for gift in c.gifts.iter().map(|k| k.id.as_str()) {
            assert!(c.gift_size(gift).is_some(), "{gift}");
        }
        assert_eq!(c.gift_size("no-such-gift"), None);
    }

    // The desktop draws a planted tree at its stage's size, from the table the yard reads.
    #[test]
    fn every_tree_has_a_size_at_each_stage_and_flowers_their_stature() {
        let c = catalog();
        assert_eq!(c.tree_size("cherry", 0), Some((35.0, 40.0)));
        assert_eq!(c.tree_size("cherry", 2), Some((160.0, 170.0)));
        for tree in c.trees.iter().map(|k| k.id.as_str()) {
            let sizes: Vec<_> = (0..3).map(|stage| c.tree_size(tree, stage).unwrap()).collect();
            assert!(sizes.windows(2).all(|w| w[0].1 < w[1].1), "{tree} grows taller");
        }
        assert_eq!(c.tree_size("cherry", 3), None);
        assert_eq!(c.tree_size("bench", 0), None);
        // As tall as its kind grows (src/yard/catalog.js treeSize): a seedling as any other, a young
        // tree halfway there.
        let (meta, lilac) = (c.tree_size("metasequoia", 2).unwrap(), c.tree_size("lilac", 2).unwrap());
        assert!((meta.1 - 170.0 * 1.45).abs() < 1e-9 && (meta.0 - 160.0 * 1.45).abs() < 1e-9);
        assert!((lilac.1 - 170.0 * 0.86).abs() < 1e-9);
        assert_eq!(c.tree_size("metasequoia", 0), Some((35.0, 40.0)));
        assert!((c.tree_size("metasequoia", 1).unwrap().1 - 95.0 * 1.225).abs() < 1e-9);
        assert_eq!(c.stature("sunflower"), 1.4);
        assert_eq!(c.stature("tulip"), 1.0);
    }

    #[test]
    fn environmental_weights_cover_each_season_weather_and_place_without_mixing_rarities() {
        let affinity = serde_json::json!({"seasons":["spring"],"weather":["rain"],"places":["woodland","custom"]});
        let c: Catalog = serde_json::from_value(serde_json::json!({
            "garden":{"stages":[]},"flowers":[],"gifts":[],"fish":[],"bugs":[],
            "trees":[{"id":"favoured","affinity":affinity},{"id":"neutral"}],
            "treasures":[{"id":"favoured","rarity":"common","weight":1,"affinity":affinity},{"id":"neutral","rarity":"common","weight":1},
                         {"id":"favoured","rarity":"uncommon","weight":1,"affinity":affinity},{"id":"neutral","rarity":"uncommon","weight":1}]
        })).unwrap();
        for season in ["spring", "summer", "autumn", "winter"] {
            for weather in ["clear", "rain", "snow"] {
                for world in ["woodland", "courtyard", "lakeside", "custom"] {
                    let context = DiscoveryContext {
                        season: season.into(),
                        weather: weather.into(),
                        rainbow: false,
                        trail: None,
                    };
                    let expected = (if season == "spring" { 2 } else { 1 })
                        * (if weather == "rain" { 2 } else { 1 })
                        * (if world == "woodland" { 2 } else { 1 });
                    let total = expected + 1;
                    assert_eq!(
                        (0..total)
                            .filter(|roll| c.tree(*roll, Some(&context), world) == Some("favoured"))
                            .count() as u64,
                        expected
                    );
                    for rarity in ["common", "uncommon"] {
                        assert_eq!(
                            (0..total)
                                .filter(|roll| c.treasure(rarity, *roll, Some(&context), world) == Some("favoured"))
                                .count() as u64,
                            expected
                        );
                    }
                }
            }
        }
        assert_eq!(c.tree(0, None, "woodland"), Some("favoured"));
        assert_eq!(c.tree(1, None, "woodland"), Some("neutral"));
        assert_eq!(c.treasure("common", 1, None, "woodland"), Some("neutral"));
        assert_eq!(c.treasure("uncommon", 1, None, "woodland"), Some("neutral"));
        assert!(c.is_uncommon_treasure("favoured"));
        assert!(!c.is_uncommon_treasure("absent"));
    }

    #[test]
    fn the_winter_lights_bring_their_gifts_in_order_and_the_snowman_is_built() {
        // The tree, the reindeer and Santa first, as before; then the newer decorations, a big tree last.
        let lights = [
            "xmas_tree",
            "baby_reindeer",
            "santa",
            "ribbon_tree",
            "light_arch",
            "gift_stack",
            "wreath_stand",
            "candy_lamp",
            "retro_tree",
            "gingerbread_house",
            "sundries_cart",
            "ribbon_tree_big",
            "retro_tree_big",
        ];
        assert_eq!(event_gifts("lights", "2026-12-01"), lights);
        assert_eq!(event_gifts("lights", "2026-12-31"), lights);
        assert_eq!(event_gifts("lights", "2026-11-15"), lights, "from mid-November");
        assert!(event_gifts("lights", "2026-11-14").is_empty());
        assert!(
            event_gifts("lights", "2026-06-15").is_empty(),
            "December in the south too"
        );
        let c = catalog();
        assert!(
            c.is_gift("snowman") && !c.gifts().contains(&"snowman") && !c.event_gifts("lights").contains(&"snowman")
        );
        assert_eq!(
            &c.gifts()[..16],
            [
                "bench",
                "lantern",
                "birdhouse",
                "pond",
                "mailbox",
                "picnic",
                "pinwheel",
                "campfire",
                "swing",
                "flowerpot",
                "stump",
                "tent",
                "signpost",
                "windchime",
                "bunny_watering_can",
                "hedgehog_planter"
            ],
            "mementos stay as they were"
        );
        assert!(lights.iter().all(|k| c.kept_in_box(k) && c.comes_and_goes(k)));
        assert!(!c.kept_in_box("snowman") && c.comes_and_goes("snowman"));
        assert!(!c.kept_in_box("bench") && !c.comes_and_goes("bench"));
    }

    #[test]
    fn the_catalogue_the_page_reads_is_built_in() {
        let c = catalog();
        assert!(c.is_flower("tulip") && !c.is_flower("weed"));
        assert_eq!(
            c.gifts().first(),
            Some(&"bench"),
            "the first gift is the catalogue's first"
        );
        assert_eq!(c.fish_max("carp"), Some(80.0));
        assert!(c.is_bug("firefly") && !c.is_bug("carp"));
        assert!(c.is_shoot("morel") && c.is_shoot("shepherds_purse") && !c.is_shoot("carp") && !c.is_shoot("tulip"));
        assert_eq!(c.bloom_after_ms(), 4 * 60 * 60 * 1000);
        // An event's gift comes only on its days, six months later in the south, and is not one of
        // the everyday gifts; the new year is the same everywhere.
        assert_eq!(event_gifts("blossom", "2026-04-05"), ["cherry_sapling"]);
        assert_eq!(
            event_gifts("blossom", "2026-10-05"),
            ["cherry_sapling"],
            "spring in the south"
        );
        assert!(event_gifts("blossom", "2026-06-05").is_empty());
        // The rainy season keeps dates of its own in the south (January 8 to 19), not six months on
        // under the winter lights.
        assert!(
            !event_gifts("rainy", "2027-01-15").is_empty(),
            "the south's rainy season"
        );
        assert!(
            event_gifts("rainy", "2026-12-15").is_empty(),
            "not under the winter lights"
        );
        assert_eq!(event_gifts("newyear", "2027-01-02"), ["kite"]);
        assert!(event_gifts("bogus", "2026-04-05").is_empty());
        // The dates the page is checked against too (tests/fixtures/event-dates.json): on every day
        // the page sees an event with a gift, north or south, the backend gives that gift.
        let fixture: serde_json::Value =
            serde_json::from_str(include_str!("../../../tests/fixtures/event-dates.json")).unwrap();
        for case in fixture["cases"].as_array().unwrap() {
            let (day, event) = (case["day"].as_str().unwrap(), case["event"].as_str());
            if let Some(e) = event.and_then(|id| events().events.iter().find(|e| e.id == id)) {
                assert_eq!(event_gifts(&e.id, day), c.event_gifts(&e.id), "{day}: {}", e.id);
                assert!(!event_gifts(&e.id, day).is_empty(), "{day}: {}", e.id);
            }
        }
        // Six months on stays inside the month: August 31 starts on February 28 and ends on the 29th.
        assert_eq!(
            (later(831, false), later(831, true), later(1231, true)),
            (228, 229, 630)
        );
        assert!(c.is_gift("snowman") && !c.gifts().contains(&"snowman"));
        // Every event has at least one gift that is in the catalogue as its own.
        for e in &events().events {
            assert!(!c.event_gifts(&e.id).is_empty(), "{}", e.id);
        }
        // Every id is a name the album and state.json keep as they are.
        for id in c
            .flowers
            .iter()
            .chain(&c.gifts)
            .chain(&c.bugs)
            .chain(&c.shoots)
            .map(|k| &k.id)
            .chain(c.fish.iter().map(|f| &f.id))
        {
            assert!(id.bytes().all(|b| b.is_ascii_lowercase() || b == b'_'), "{id}");
        }
    }
}
