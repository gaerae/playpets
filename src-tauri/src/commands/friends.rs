// Commands about the friends themselves: joining, leaving, their looks, gifts and the bond.
use super::*;

// Commands with more to them than a line.
/// (x, y, day, event, friend, away): the friend brings an everyday gift, on a day the two did something
/// together (bond.rs counts it). Where it comes is decided here alone (Out).
pub(super) fn receive_gift(c: &Ctx) -> Result<Value, String> {
    let (x, y) = (c.float(0), c.float(1));
    let (day, from) = (c.text(2), c.text(4));
    let now = now_ms();
    // A day that has not come anywhere yet is a clock set ahead (pets::has_come).
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    let desk = c.app.state::<crate::app::OverlayHandle>().0.clone();
    let spot = |friend: &str, item: &overlay::Item| desk.beside(friend, item);
    let out = Out {
        seen: yard_seen(window::is_shown(), c.arg(5)),
        spot: &spot,
    };
    commit(c.app, &c.state, |d| {
        // A clock set ahead and put right while the app ran left a day still to come.
        let latest = crate::pets::latest_day(now_ms());
        crate::pets::forget_days_after(&mut d.bonds, &mut d.garden, &latest);
        let (answer, told) = everyday_gift(d, (x, y), day, c.arg(3).as_str(), from, now, out)?;
        // Before the change is shown: the desktop hears who brought it before the gift arrives.
        if let Some(told) = told {
            push_event(c.app, &told);
        }
        Ok(answer)
    })
}

/// Whether the yard can be seen: the window is `shown` (window::is_shown) and the page did not say
/// nobody sees it (`away`), as a macOS window covered by other apps keeps shown with its page hidden.
fn yard_seen(shown: bool, away: &Value) -> bool {
    shown && away.as_bool() != Some(true)
}

/// Where a gift comes, which only the backend decides, so the yard and the desktop never both
/// take it: `seen` is whether the yard can be seen (window::is_shown), and `spot` finds the place
/// beside a friend out on the desktop (overlay.rs beside).
#[derive(Clone, Copy)]
pub(super) struct Out<'a> {
    pub seen: bool,
    pub spot: &'a Beside<'a>,
}
/// The place beside the friend `from` on the desktop for an item (overlay.rs beside).
pub(super) type Beside<'a> = dyn Fn(&str, &overlay::Item) -> Option<(f64, f64)> + 'a;

/// An everyday gift from `from` set down at `at` in the yard (garden.rs gift), with the closeness it
/// brings counted in the same change, so a level it brings is cheered where the gift came: the
/// gift for the page, with whether it went to the desktop and the friend's level, and what the
/// desktop is told (told).
pub(super) fn everyday_gift(
    d: &mut AppData,
    (x, y): (f64, f64),
    day: &str,
    event: Option<&str>,
    from: &str,
    now: u64,
    out: Out,
) -> Result<(Value, Option<Value>), String> {
    require_pet(d, from)?;
    if !d.bonds.together_on(from, day) {
        return Err(i18n::t("error.bad_request"));
    }
    // The garden changes before befriend below, which cannot refuse once together_on has passed: the
    // day is one befriend already checked for this friend, and a gift is a reason it knows.
    if d.garden.brings_packet(event, day) {
        let packet = d.garden.packet(day, now)?;
        let (_, level, up) = d.bonds.befriend(from, "gift", day, now)?;
        let desktop = told_out(d, from, out);
        let mut answer = json!(packet);
        answer["desktop"] = json!(desktop);
        answer["up"] = json!(up);
        answer["level"] = json!(level);
        return Ok((
            answer,
            desktop.then(|| packet_told(&packet, from, false, up.then_some(level))),
        ));
    }
    let given = d.garden.gift(x, y, day, now, event, from)?;
    let (_, level, up) = d.bonds.befriend(from, "gift", day, now)?;
    let desktop = brought_out(d, &given, from, out);
    let mut answer = json!(given);
    answer["desktop"] = json!(desktop);
    answer["up"] = json!(up);
    answer["level"] = json!(level);
    Ok((answer, desktop.then(|| told(&given, from, false, up.then_some(level)))))
}

/// A thanks gift from `from` for reaching `level` (garden.rs thanks), set down at `at` in the yard
/// or out on the desktop as an everyday gift is (brought_out): the gift for the page, with whether
/// it went to the desktop, and what the desktop is told.
#[allow(clippy::too_many_arguments)]
pub(super) fn thanks_brought(
    d: &mut AppData,
    from: &str,
    level: u32,
    (x, y): (f64, f64),
    day: &str,
    event: Option<&str>,
    now: u64,
    out: Out,
) -> Result<(Value, Option<Value>), String> {
    require_pet(d, from)?;
    if d.bonds.level_of(from) < level || !d.bonds.together_on(from, day) {
        return Err(i18n::t("error.bad_request"));
    }
    if !d.garden.owes_memento(from, level) && d.garden.brings_packet(event, day) {
        let packet = d.garden.thanks_packet(from, level, now)?;
        let desktop = told_out(d, from, out);
        let mut answer = json!(packet);
        answer["desktop"] = json!(desktop);
        return Ok((answer, desktop.then(|| packet_told(&packet, from, true, None))));
    }
    let given = d.garden.thanks(from, level, x, y, now, event, day)?;
    let desktop = brought_out(d, &given, from, out);
    let mut answer = json!(given);
    answer["desktop"] = json!(desktop);
    Ok((answer, desktop.then(|| told(&given, from, true, None))))
}

/// Whether the desktop tells of what `from` brought: while the yard is not seen and the friend is
/// out on the desktop.
fn told_out(d: &AppData, from: &str, out: Out) -> bool {
    !out.seen && d.pets.iter().any(|p| p.id == from && p.on_desktop)
}

/// What the desktop is told of a packet a friend out there brought (overlay.js): as a gift that
/// waits in the album, nothing comes out, and `packet` says what it was.
fn packet_told(packet: &crate::pets::garden::Packet, from: &str, thanks: bool, level: Option<u32>) -> Value {
    json!({
        "type": "brought",
        "petId": from,
        "decorId": null,
        "memento": false,
        "thanks": thanks,
        "level": level,
        "packet": packet.packet,
    })
}

/// Whether the desktop tells of the gift `given` that `from` brought: while the yard is not seen and
/// the friend is out on the desktop. It comes out there too, beside the friend, unless the yard was
/// full and it waits in the album; in the yard it stays as well, as everything out does.
fn brought_out(d: &mut AppData, given: &crate::pets::garden::Given, from: &str, out: Out) -> bool {
    if !told_out(d, from, out) {
        return false;
    }
    let AppData { pets, garden, .. } = d;
    let id = &given.decor.id;
    if !given.boxed && crate::desktop::items::set(pets, garden, id, true).is_ok() {
        let spot = crate::desktop::items::one(pets, garden, id).and_then(|item| (out.spot)(from, &item));
        if let Some((x, y)) = spot {
            crate::desktop::items::place(pets, garden, id, x.round() as i64, y.round() as i64, None);
        }
    }
    true
}

/// What the desktop is told of a gift a friend out there brought (overlay.js): who, the gift that
/// comes out beside it (none while it waits in the album), whether it is a memento or a thanks
/// gift, and the level the gift's closeness raised the friend to.
fn told(given: &crate::pets::garden::Given, from: &str, thanks: bool, level: Option<u32>) -> Value {
    json!({
        "type": "brought",
        "petId": from,
        "decorId": (!given.boxed).then_some(&given.decor.id),
        "memento": given.decor.memento,
        "thanks": thanks,
        "level": level,
    })
}

/// (book, id, hook, local day): an album find hung on the Christmas tree (garden.rs hang_ornament).
pub(super) fn hang_ornament(c: &Ctx) -> Result<Value, String> {
    let (book, id, day) = (c.text(0), c.text(1), c.text(3));
    let hook = c
        .arg(2)
        .as_u64()
        .and_then(|h| u32::try_from(h).ok())
        .ok_or_else(|| i18n::t("error.bad_request"))?;
    // A day that has not come anywhere yet is a clock set ahead (pets::has_come).
    if !crate::pets::has_come(day, now_ms()) {
        return Err(i18n::t("error.bad_request"));
    }
    commit(c.app, &c.state, |d| {
        crate::pets::forget_days_after(&mut d.bonds, &mut d.garden, &crate::pets::latest_day(now_ms()));
        let AppData { garden, album, .. } = d;
        garden.hang_ornament(album, book, id, hook, day).map(|o| json!(o))
    })
}

/// (book, id, local day): an ornament taken down again, its hook free; the day's count stays
/// (garden.rs take_down_ornament).
pub(super) fn take_down_ornament(c: &Ctx) -> Result<Value, String> {
    let (book, id, day) = (c.text(0), c.text(1), c.text(2));
    if !crate::pets::has_come(day, now_ms()) {
        return Err(i18n::t("error.bad_request"));
    }
    commit(c.app, &c.state, |d| {
        crate::pets::forget_days_after(&mut d.bonds, &mut d.garden, &crate::pets::latest_day(now_ms()));
        d.garden.take_down_ornament(book, id, day).map(|o| json!(o))
    })
}

/// (local day, event): Santa's sack, asked when the yard opens on a day of the event's sack
/// (garden.rs sack); the gifts it put in the album, none on any other day.
pub(super) fn santa_sack(c: &Ctx) -> Result<Value, String> {
    let day = c.text(0);
    let now = now_ms();
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    commit(c.app, &c.state, |d| sack_brought(d, day, c.arg(1).as_str(), now))
}
fn sack_brought(d: &mut AppData, day: &str, event: Option<&str>, now: u64) -> Result<Value, String> {
    d.garden.sack(event, day, now).map(|sack| json!(sack))
}

/// (x, y): a snowman built there (garden.rs build_snowman).
pub(super) fn build_snowman(c: &Ctx) -> Result<Value, String> {
    let (x, y) = (c.float(0), c.float(1));
    let now = now_ms();
    commit(c.app, &c.state, |d| d.garden.build_snowman(x, y, now).map(|s| json!(s)))
}

/// (friend, level, x, y, local day, away, event): a friend that grew closer brings a gift for the level it
/// reached, on a day the person did something with it, as an everyday gift comes.
pub(super) fn thanks_gift(c: &Ctx) -> Result<Value, String> {
    let (from, x, y, day) = (c.text(0), c.float(2), c.float(3), c.text(4));
    let level = c.arg(1).as_u64().unwrap_or(0) as u32;
    let now = now_ms();
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    let desk = c.app.state::<crate::app::OverlayHandle>().0.clone();
    let spot = |friend: &str, item: &overlay::Item| desk.beside(friend, item);
    let out = Out {
        seen: yard_seen(window::is_shown(), c.arg(5)),
        spot: &spot,
    };
    commit(c.app, &c.state, |d| {
        let (answer, told) = thanks_brought(d, from, level, (x, y), day, c.arg(6).as_str(), now, out)?;
        if let Some(told) = told {
            push_event(c.app, &told);
        }
        Ok(answer)
    })
}

/// Something done together with a friend: its bond grows (bond.rs keeps what it is worth).
pub(super) fn befriend(c: &Ctx) -> Result<Value, String> {
    let now = now_ms();
    let (pet, reason, day) = (c.text(0), c.text(1), c.text(2));
    // Every reason counts toward a day that has come; time together also waits its turn by the clock.
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    let mut d = lock(&c.state);
    require_pet(&d, pet)?;
    let before = d.bonds.get(pet).cloned();
    let (points, level, up) = d.bonds.befriend(pet, reason, day, now)?;
    // A pat past the day's cap changes nothing: no save, no redraw of every page. A pat that counts
    // is shown at once and written with the next few: a burst of pats is one write.
    if d.bonds.get(pet) != before.as_ref() {
        crate::app::show_and_save_soon(c.app, d);
    }
    Ok(json!({"points": points, "level": level, "up": up}))
}

/// (friends, reason, local day): something done with several friends at once, time together
/// above all: each bond grows as `befriend` grows it, and the change is saved and shown once.
/// Returns each friend's {points, level, up}; one gone meanwhile is left out.
pub(super) fn befriend_many(c: &Ctx) -> Result<Value, String> {
    let now = now_ms();
    let ids = c.parse::<Vec<String>>(0)?;
    let (reason, day) = (c.text(1), c.text(2));
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    let mut d = lock(&c.state);
    let (answer, changed) = befriend_all(&mut d, &ids, reason, day, now)?;
    if changed {
        crate::app::show_and_save_soon(c.app, d);
    }
    Ok(answer)
}

/// The bonds of every friend among `ids` grow (each once), and whether any changed, so the
/// caller saves and shows them once.
fn befriend_all(d: &mut AppData, ids: &[String], reason: &str, day: &str, now: u64) -> Result<(Value, bool), String> {
    let mut answer = serde_json::Map::new();
    let mut changed = false;
    for id in ids {
        if answer.contains_key(id) || require_pet(d, id).is_err() {
            continue;
        }
        let before = d.bonds.get(id).cloned();
        let (points, level, up) = d.bonds.befriend(id, reason, day, now)?;
        changed |= d.bonds.get(id) != before.as_ref();
        answer.insert(id.clone(), json!({"points": points, "level": level, "up": up}));
    }
    Ok((Value::Object(answer), changed))
}

/// A plant the page sees in flower: counted in the album the first time.
pub(super) fn bloomed(c: &Ctx) -> Result<Value, String> {
    let now = now_ms();
    let mut d = lock(&c.state);
    // Asked again for a plant already counted: nothing changes, nothing is saved.
    let Some(kind) = d.garden.bloom(c.text(0), now)? else {
        return Ok(Value::Null);
    };
    let entry = d.album.flowered(&kind, now);
    crate::app::show_and_save(c.app, d)?;
    Ok(json!({"kind": kind, "entry": entry}))
}

/// (friend, book, kind, local day): a friend wishes for something the yard can give now (the page
/// picks it, src/yard/wish-rules.js); one wish a day (pets/wish.rs).
pub(super) fn make_wish(c: &Ctx) -> Result<Value, String> {
    let day = c.text(3);
    let now = now_ms();
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    commit(c.app, &c.state, |d| {
        crate::pets::forget_days_after(&mut d.bonds, &mut d.garden, &crate::pets::latest_day(now));
        wish_made(d, c.text(0), c.text(1), c.text(2), day)
    })
}
fn wish_made(d: &mut AppData, friend: &str, book: &str, kind: &str, day: &str) -> Result<Value, String> {
    require_pet(d, friend)?;
    let AppData { garden, album, .. } = d;
    garden.make_wish(album, friend, book, kind, day).map(|w| json!(w))
}

/// (local day): the day's wish is let go, from its card or after the chat (src/yard/wish.js); it
/// ends without coming true. Returns the friend who made it.
pub(super) fn let_go_wish(c: &Ctx) -> Result<Value, String> {
    let day = c.text(0);
    if !crate::pets::has_come(day, now_ms()) {
        return Err(i18n::t("error.bad_request"));
    }
    commit(c.app, &c.state, |d| {
        d.garden.let_go_wish(day).map(|friend| json!(friend))
    })
}

/// (local day): the day's wish keeps its tag off until the day ends, from its card's Hide for today
/// (src/yard/wish.js); it stays open. Returns the friend who made it.
pub(super) fn hide_wish(c: &Ctx) -> Result<Value, String> {
    let day = c.text(0);
    if !crate::pets::has_come(day, now_ms()) {
        return Err(i18n::t("error.bad_request"));
    }
    commit(c.app, &c.state, |d| d.garden.hide_wish(day).map(|friend| json!(friend)))
}

/// (local day, x, y, away, event): the day's wish came true, once the album holds one more of its kind than when
/// it was made. Its friend grows closer, and now and then sets a gift down at (x, y). Returns
/// {friend, points, level, up, gift}, the gift null when none came.
pub(super) fn grant_wish(c: &Ctx) -> Result<Value, String> {
    let (day, x, y) = (c.text(0), c.float(1), c.float(2));
    let now = now_ms();
    if !crate::pets::has_come(day, now) {
        return Err(i18n::t("error.bad_request"));
    }
    // The first UUID bytes carry no fixed version or variant bits (as the dig's roll).
    let entropy = uuid::Uuid::new_v4();
    let roll = (u32::from_le_bytes(entropy.as_bytes()[..4].try_into().unwrap()) % 100) as u8;
    let desk = c.app.state::<crate::app::OverlayHandle>().0.clone();
    let spot = |friend: &str, item: &overlay::Item| desk.beside(friend, item);
    let out = Out {
        seen: yard_seen(window::is_shown(), c.arg(3)),
        spot: &spot,
    };
    commit(c.app, &c.state, |d| {
        let (answer, told) = wish_granted(d, day, c.arg(4).as_str(), (x, y), now, roll, out)?;
        // Before the change is shown: the desktop hears of it before the gift arrives.
        if let Some(told) = told {
            push_event(c.app, &told);
        }
        Ok(answer)
    })
}
/// The day's wish come true (pets/wish.rs grant_wish): its friend grows closer, and sometimes brings a
/// gift, set down at `at` in the yard or out on the desktop as an everyday gift is (brought_out).
/// The answer for the page says whether the desktop told it; what the desktop is told goes with it.
fn wish_granted(
    d: &mut AppData,
    day: &str,
    event: Option<&str>,
    (x, y): (f64, f64),
    now: u64,
    roll: u8,
    out: Out,
) -> Result<(Value, Option<Value>), String> {
    let AppData {
        garden, album, bonds, ..
    } = d;
    let friend = garden.grant_wish(album, day)?;
    // The day is a date that has come (checked above), so the bond takes it.
    let (points, level, up) = bonds.befriend(&friend, "wish", day, now)?;
    // A full yard with every kind out or waiting brings none, and the wish still came true. Once
    // every everyday kind came, the gift is a packet.
    let brings = roll < crate::pets::wish::GIFT_ODDS;
    let packet_due = garden.brings_packet(event, day);
    let packet = (brings && packet_due).then(|| garden.wish_packet(now).ok()).flatten();
    let gift = (brings && !packet_due)
        .then(|| garden.wish_gift(&friend, x, y, now, event, day).ok())
        .flatten();
    // Told on the desktop while the yard is not seen and the friend is out there, gift or not.
    let desktop = told_out(d, &friend, out);
    if let Some(given) = gift.as_ref().filter(|_| desktop) {
        brought_out(d, given, &friend, out);
    }
    let told = desktop.then(|| {
        let mut told = json!({
            "type": "wished",
            "petId": friend,
            "decorId": gift.as_ref().filter(|g| !g.boxed).map(|g| &g.decor.id),
            "gift": gift.is_some() || packet.is_some(),
            "level": up.then_some(level),
        });
        if let Some(packet) = &packet {
            told["packet"] = json!(packet.packet);
        }
        told
    });
    let brought = match &packet {
        Some(packet) => json!(packet),
        None => json!(gift),
    };
    let answer =
        json!({"friend": friend, "points": points, "level": level, "up": up, "gift": brought, "desktop": desktop});
    Ok((answer, told))
}

/// The realistic look is a choice only for a pet file that has one (catalog::realistic_appearance).
pub(super) fn has_realistic_art(asset: &catalog::Asset) -> bool {
    asset.realistic_sprite_paths.contains_key("default")
}

pub(super) fn add_pet(
    app: &AppHandle,
    state: &State<Shared>,
    asset_id: &str,
    options: &Value,
) -> Result<Value, String> {
    commit(app, state, |d| {
        let Some(asset) = d.assets.iter().find(|a| a.id == asset_id) else {
            return Err(i18n::t("error.pet_missing"));
        };
        let mut pet = model::create_pet_with_options(asset_id, &d.pets, options)?;
        if pet.visual_style == model::VisualStyle::Realistic && !has_realistic_art(asset) {
            return Err(i18n::t("error.bad_settings"));
        }
        // A new friend starts out as its pet file describes it; people edit from there.
        pet.persona = asset.intro.chars().take(crate::pets::model::PERSONA_MAX).collect();
        let out = serde_json::to_value(&pet).unwrap();
        d.pets.push(pet);
        Ok(out)
    })
}

pub(super) fn update_pet(
    app: &AppHandle,
    state: &State<Shared>,
    cli: &chat::cli::CliManager,
    id: &str,
    patch: &Value,
) -> Result<Value, String> {
    let mut d = lock(state);
    require_pet(&d, id)?;
    let provider_of = |d: &AppData| d.pets.iter().find(|p| p.id == id).map(|p| p.provider_id.clone());
    if let Some(wanted) = patch.get("providerId") {
        let wanted = wanted.as_str().unwrap_or("");
        if !wanted.is_empty() && providers::find(&d, wanted).is_none() {
            return Err(i18n::t("provider.missing"));
        }
        if d.talks.busy(id) {
            return Err(i18n::t("provider.busy"));
        }
    }
    // Turning a friend realistic needs that art; one already realistic keeps saving its other
    // settings even if its pet file lost the art since.
    if patch.get("visualStyle").and_then(model::VisualStyle::from_value) == Some(model::VisualStyle::Realistic) {
        let pet = d.pets.iter().find(|p| p.id == id);
        let allowed = pet.is_some_and(|p| {
            p.visual_style == model::VisualStyle::Realistic
                || d.assets.iter().any(|a| a.id == p.asset_id && has_realistic_art(a))
        });
        if !allowed {
            return Err(i18n::t("error.bad_settings"));
        }
    }
    let before = provider_of(&d);
    model::update_pet(&mut d.pets, id, patch)?;
    // A conversation belongs to the AI it was held with.
    if provider_of(&d) != before {
        chat::reset(&mut d, cli, id);
    }
    // A friend that walked somewhere is saved with the next few; anything else at once.
    let only_moved = patch
        .as_object()
        .is_some_and(|o| o.keys().all(|k| k == "x" || k == "y"));
    if only_moved {
        // A friend arrived somewhere: the page already drew it there, so it only hears where,
        // rather than the whole state again (which every window would re-render).
        crate::app::persist_soon(app);
        if let Some(p) = d.pets.iter().find(|p| p.id == id) {
            push_event(app, &json!({"type": "pet-moved", "petId": id, "x": p.x, "y": p.y}));
        }
    } else {
        crate::app::show_and_save(app, d)?;
    }
    Ok(Value::Null)
}

pub(super) fn remove_pet(
    app: &AppHandle,
    state: &State<Shared>,
    cli: &chat::cli::CliManager,
    id: &str,
) -> Result<Value, String> {
    commit(app, state, |d| forget(d, cli, id).map(|()| Value::Null))
}

/// Everything the state keeps about a friend goes with it: its talk, state, notes, bond and thanks.
fn forget(d: &mut AppData, cli: &chat::cli::CliManager, id: &str) -> Result<(), String> {
    require_pet(d, id)?;
    chat::cancel(d, cli, id);
    d.pets.retain(|p| p.id != id);
    chat::reset(d, cli, id);
    d.statuses.remove(id);
    d.activity.remove(id);
    d.bonds.forget(id);
    d.garden.forget_friend(id);
    d.letters.forget_friend(id);
    d.notes.forget_friend(id);
    // An agent that reported to this friend goes back to the first one.
    d.agent_pets.retain(|_, pet| pet != id);
    Ok(())
}

/// A press, a treat, a wave or a jump; without a friend named, everyone joins in. A pat given on
/// the desktop (`desktop_day`, the person's day there) counts toward closeness here and answers with
/// the friend's {points, level, up}, so its own window cheers a level; the yard counts its pats
/// itself (bond.js befriend).
pub(super) fn play(
    app: &AppHandle,
    state: &State<Shared>,
    action: &str,
    pet_id: Option<&str>,
    desktop_day: Option<&str>,
    overlay_may: &dyn Fn(&str) -> bool,
) -> Result<Value, String> {
    if !["pet", "treat", "wave", "jump"].contains(&action) {
        return Err(i18n::t("error.unknown_play"));
    }
    if let Some(id) = pet_id {
        require_pet(&lock(state), id)?;
        if !overlay_may(id) {
            return Err(i18n::t("error.bad_request"));
        }
    }
    push_event(app, &json!({"type": "play", "action": action, "petId": pet_id}));
    let (Some(id), Some(day), "pet") = (pet_id, desktop_day, action) else {
        return Ok(Value::Null);
    };
    let mut d = lock(state);
    let Some((answer, changed)) = desktop_pat(&mut d, id, day, now_ms()) else {
        return Ok(Value::Null);
    };
    // As a pat in the yard: shown at once, written with the next few.
    if changed {
        crate::app::show_and_save_soon(app, d);
    }
    Ok(answer)
}

/// A pat given on the desktop counts as one in the yard does, within the day's caps (bond.rs): the
/// friend's {points, level, up}, and whether its bond changed. A day that has not come anywhere (a
/// clock set ahead) or a friend gone meanwhile counts nothing.
fn desktop_pat(d: &mut AppData, id: &str, day: &str, now: u64) -> Option<(Value, bool)> {
    if !crate::pets::has_come(day, now) || require_pet(d, id).is_err() {
        return None;
    }
    let before = d.bonds.get(id).cloned();
    let (points, level, up) = d.bonds.befriend(id, "pat", day, now).ok()?;
    Some((
        json!({"points": points, "level": level, "up": up}),
        d.bonds.get(id) != before.as_ref(),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::app::tests::yard;
    use crate::app::{Source, Status};

    #[test]
    fn a_yard_the_page_says_nobody_sees_is_not_seen() {
        // macOS keeps a window covered by other apps shown, but its page is hidden: the page's word
        // sends a gift due to a friend out on the desktop.
        assert!(yard_seen(true, &Value::Null));
        assert!(yard_seen(true, &json!(false)));
        assert!(!yard_seen(true, &json!(true)));
        assert!(!yard_seen(false, &Value::Null));
        let source = include_str!("friends.rs");
        for (command, away) in [("receive_gift", 5), ("thanks_gift", 5), ("grant_wish", 3)] {
            let body = &source[source.find(&format!("fn {command}(")).unwrap()..];
            let body = &body[..body.find("\n}\n").unwrap()];
            assert!(
                body.contains(&format!("seen: yard_seen(window::is_shown(), c.arg({away}))")),
                "{command} asks the page"
            );
        }
    }

    #[test]
    fn a_friend_who_leaves_leaves_no_trace_behind() {
        let pet = |id: &str| json!({"id": id, "assetId": "a", "name": id, "size": 96, "x": 0.5, "y": 0.5});
        let mut d = yard(json!([pet("gone"), pet("stays")]));
        let status = Status {
            state: "working".into(),
            message: String::new(),
            source: Source::Agent,
            at: 1,
            by: String::new(),
        };
        for id in ["gone", "stays"] {
            d.statuses.insert(id.into(), status.clone());
            d.activity.insert(id.into(), Vec::new());
            d.bonds.befriend(id, "gift", "2026-10-09", 0).unwrap();
        }
        d.agent_pets.insert("claude".into(), "gone".into());
        d.agent_pets.insert("codex".into(), "stays".into());
        forget(&mut d, &chat::cli::CliManager::default(), "gone").unwrap();
        assert_eq!(d.pets.iter().map(|p| p.id.as_str()).collect::<Vec<_>>(), ["stays"]);
        assert!(!d.statuses.contains_key("gone") && !d.activity.contains_key("gone"));
        assert!(d.bonds.get("gone").is_none() && d.bonds.get("stays").is_some());
        assert_eq!(d.agent_pets.get("codex").map(String::as_str), Some("stays"));
        assert!(
            !d.agent_pets.contains_key("claude"),
            "its agent goes back to the first friend"
        );
        assert!(forget(&mut d, &chat::cli::CliManager::default(), "gone").is_err());
    }

    #[test]
    fn time_together_for_everyone_is_one_change_with_each_friends_own_points() {
        use crate::pets::bond::TIME_EVERY_MS;
        let pet = |id: &str| json!({"id": id, "assetId": "a", "name": id, "size": 96, "x": 0.5, "y": 0.5});
        let pets = json!([pet("a"), pet("b"), pet("c")]);
        let (mut one_by_one, mut together) = (yard(pets.clone()), yard(pets));
        for d in [&mut one_by_one, &mut together] {
            // One friend is closer already, and was with the person a moment ago.
            d.bonds.befriend("b", "gift", "2026-10-10", 0).unwrap();
            d.bonds.befriend("b", "time", "2026-10-10", TIME_EVERY_MS).unwrap();
        }
        let now = TIME_EVERY_MS + 1000;
        let singles: Vec<_> = ["a", "b", "c"]
            .iter()
            .map(|id| one_by_one.bonds.befriend(id, "time", "2026-10-10", now).unwrap())
            .collect();
        let ids = ["a", "b", "c", "gone", "a"].map(String::from);
        let (answer, changed) = befriend_all(&mut together, &ids, "time", "2026-10-10", now).unwrap();
        assert!(changed, "one save and one push for the whole tick");
        for (id, (points, level, up)) in ["a", "b", "c"].iter().zip(singles) {
            assert_eq!(
                answer[id],
                json!({"points": points, "level": level, "up": up}),
                "{id} gains what it would alone"
            );
            assert_eq!(together.bonds.get(id), one_by_one.bonds.get(id));
        }
        assert!(answer.get("gone").is_none(), "a friend gone meanwhile is left out");
        let (_, again) = befriend_all(&mut together, &ids, "time", "2026-10-10", now + 1).unwrap();
        assert!(!again, "a tick that counts nothing saves nothing");
        assert!(befriend_all(&mut together, &ids, "nonsense", "2026-10-10", now).is_err());
        assert!(befriend_all(&mut together, &ids, "time", "someday", now).is_err());
    }

    #[test]
    fn a_wish_come_true_brings_its_friend_closer_once_and_sometimes_a_gift() {
        let pet = |id: &str| json!({"id": id, "assetId": "a", "name": id, "size": 96, "x": 0.5, "y": 0.5});
        let mut d = yard(json!([pet("pip"), pet("miso")]));
        let day = "2026-11-29";
        assert!(
            wish_made(&mut d, "gone", "fish", "carp", day).is_err(),
            "a friend in the yard makes it"
        );
        let made = wish_made(&mut d, "pip", "fish", "carp", day).unwrap();
        assert_eq!(
            (made["friend"].as_str(), made["granted"].as_bool()),
            (Some("pip"), Some(false))
        );
        assert!(
            wish_granted(&mut d, day, None, (0.5, 0.7), 1, 0, SEEN).is_err(),
            "nothing caught since the wish"
        );
        d.album.catch("fish", "carp", 20.0, 1).unwrap();
        // A roll at or over the odds brings no gift.
        let (granted, told) =
            wish_granted(&mut d, day, None, (0.5, 0.7), 1, crate::pets::wish::GIFT_ODDS, SEEN).unwrap();
        assert!(told.is_none(), "the yard seen tells it");
        assert_eq!(
            (
                granted["friend"].as_str(),
                granted["points"].as_u64(),
                granted["gift"].is_null()
            ),
            (Some("pip"), Some(4), true)
        );
        assert!(
            d.bonds.together_on("pip", day),
            "the wish counts as something done together"
        );
        d.album.catch("fish", "carp", 21.0, 2).unwrap();
        assert!(
            wish_granted(&mut d, day, None, (0.5, 0.7), 2, 0, SEEN).is_err(),
            "granted once"
        );
        assert_eq!(d.bonds.get("pip").map(|b| b.points), Some(4), "and grows the bond once");
        // The next day: a roll under the odds sets the next gift down beside the friend.
        let next = "2026-11-30";
        wish_made(&mut d, "miso", "bug", "firefly", next).unwrap();
        d.album.catch("bug", "firefly", 0.0, 3).unwrap();
        let (gifted, _) = wish_granted(&mut d, next, None, (0.4, 0.7), 3, 0, SEEN).unwrap();
        assert_eq!(gifted["gift"]["from"].as_str(), Some("miso"));
        assert!(d.garden.decor.iter().any(|g| g.from.as_deref() == Some("miso")));
        assert_eq!(d.garden.gift_day, "", "the everyday gift keeps its own day");
    }

    // The yard can be seen, with no desktop spot: what the wish tests above ask of a wish.
    const SEEN: Out = Out {
        seen: true,
        spot: &|_, _| None,
    };

    // A wish that comes true while the yard is not seen and its friend is out on the desktop is told
    // there, as a gift it brings is: the friend thanks the person, its gift comes out beside it, and a
    // level the wish reached is cheered.
    #[test]
    fn a_wish_come_true_is_told_on_the_desktop_while_its_friend_is_out_there() {
        let day = "2026-11-29";
        let spot = |_: &str, _: &crate::desktop::overlay::Item| Some((300.0, 640.0));
        let away = Out {
            seen: false,
            spot: &spot,
        };
        let mut d = yard(json!([friend_out("pip", true)]));
        wish_made(&mut d, "pip", "fish", "carp", day).unwrap();
        d.album.catch("fish", "carp", 20.0, 1).unwrap();
        d.bonds.0.entry("pip".into()).or_default().points = 58;
        let (answer, told) = wish_granted(&mut d, day, None, (0.5, 0.7), NOW, 0, away).unwrap();
        let told = told.expect("the desktop is told");
        let gift = answer["gift"]["id"].as_str().unwrap().to_string();
        assert_eq!(answer["desktop"].as_bool(), Some(true));
        assert_eq!(
            (
                told["type"].as_str(),
                told["petId"].as_str(),
                told["decorId"].as_str(),
                told["level"].as_u64()
            ),
            (Some("wished"), Some("pip"), Some(gift.as_str()), Some(2))
        );
        // A gift came: told apart from none, so one that waits in the album (a full yard, no
        // decorId) is still said.
        assert_eq!(told["gift"].as_bool(), Some(true));
        assert!(
            d.garden.decor.iter().any(|g| g.id == gift && g.on_desktop),
            "its gift is out there"
        );

        // No gift this time: the desktop says the thanks alone.
        let mut d = yard(json!([friend_out("pip", true)]));
        wish_made(&mut d, "pip", "fish", "carp", day).unwrap();
        d.album.catch("fish", "carp", 20.0, 1).unwrap();
        let (_, told) = wish_granted(&mut d, day, None, (0.5, 0.7), NOW, u8::MAX, away).unwrap();
        assert_eq!(told.expect("told")["gift"].as_bool(), Some(false));

        // A friend in the yard only: the yard tells it, even with the yard unseen.
        let mut d = yard(json!([friend_out("miso", false)]));
        wish_made(&mut d, "miso", "fish", "carp", day).unwrap();
        d.album.catch("fish", "carp", 20.0, 1).unwrap();
        let (answer, told) = wish_granted(&mut d, day, None, (0.5, 0.7), NOW, 0, away).unwrap();
        assert_eq!((answer["desktop"].as_bool(), told), (Some(false), None));
    }

    // Once every everyday kind came, a friend brings a packet wherever a gift would come: its
    // closeness still counts, nothing comes out on the desktop, and the desktop hears what it was.
    #[test]
    fn once_every_kind_came_friends_bring_packets_in_every_way_a_gift_comes() {
        let day = "2026-11-29";
        let spot = |_: &str, _: &crate::desktop::overlay::Item| Some((300.0, 640.0));
        let away = Out {
            seen: false,
            spot: &spot,
        };
        let all: Vec<String> = crate::pets::content::catalog()
            .gifts()
            .iter()
            .map(|k| k.to_string())
            .collect();
        let mut d = yard(json!([friend_out("a", true)]));
        d.garden.received = all.clone();
        d.bonds.befriend("a", "pat", day, 0).unwrap();
        // NOW's second is even: seeds.
        let (answer, told) = everyday_gift(&mut d, (0.3, 0.6), day, None, "a", NOW, away).unwrap();
        assert_eq!(
            (
                answer["packet"].as_str(),
                answer["count"].as_u64(),
                answer["desktop"].as_bool()
            ),
            (Some("seeds"), Some(3), Some(true))
        );
        assert_eq!((d.garden.seeds, d.garden.decor.len()), (3, 0));
        assert_eq!(
            told,
            Some(
                json!({"type": "brought", "petId": "a", "decorId": null, "memento": false, "thanks": false, "level": null, "packet": "seeds"})
            )
        );
        assert_eq!(d.bonds.get("a").unwrap().points, 1 + 5, "the closeness came with it");
        assert!(
            everyday_gift(&mut d, (0.3, 0.6), day, None, "a", NOW, away).is_err(),
            "a week apart"
        );

        // A thanks gift for a level is a packet too, once a level.
        d.bonds.0.get_mut("a").unwrap().points = 60;
        let (answer, told) = thanks_brought(&mut d, "a", 2, (0.3, 0.6), day, None, NOW + 1000, away).unwrap();
        assert_eq!(answer["packet"].as_str(), Some("sapling"));
        assert_eq!(told.unwrap()["packet"].as_str(), Some("sapling"));
        assert_eq!(d.garden.thanked.get("a"), Some(&2));
        assert!(thanks_brought(&mut d, "a", 2, (0.3, 0.6), day, None, NOW, away).is_err());

        // A wish come true with a gift brings a packet.
        let mut d = yard(json!([friend_out("pip", true)]));
        d.garden.received = all;
        wish_made(&mut d, "pip", "fish", "carp", day).unwrap();
        d.album.catch("fish", "carp", 20.0, 1).unwrap();
        let (answer, told) = wish_granted(&mut d, day, None, (0.5, 0.7), NOW, 0, away).unwrap();
        assert_eq!(answer["gift"]["packet"].as_str(), Some("seeds"));
        let told = told.unwrap();
        assert_eq!(
            (told["gift"].as_bool(), &told["decorId"], told["packet"].as_str()),
            (Some(true), &Value::Null, Some("seeds"))
        );
        assert!(d.garden.decor.is_empty());

        // During an event with its own gifts left, they still come first.
        let mut d = yard(json!([friend_out("a", false)]));
        d.garden.received = crate::pets::content::catalog()
            .gifts()
            .iter()
            .map(|k| k.to_string())
            .collect();
        d.bonds.befriend("a", "pat", "2026-12-01", 0).unwrap();
        let (answer, _) = everyday_gift(&mut d, (0.3, 0.6), "2026-12-01", Some("lights"), "a", NOW, SEEN).unwrap();
        assert_eq!(answer["kind"].as_str(), Some("xmas_tree"));
    }

    // Santa's sack, asked once the yard opens in the ten days before Christmas: every Christmas
    // gift not yet received waits in the album, and the answer lists them.
    #[test]
    fn santas_sack_puts_the_christmas_gifts_left_in_the_album_on_its_days_only() {
        let mut d = yard(json!([friend_out("a", false)]));
        assert_eq!(
            sack_brought(&mut d, "2026-12-14", Some("lights"), NOW).unwrap(),
            json!([])
        );
        let sack = sack_brought(&mut d, "2026-12-20", Some("lights"), NOW).unwrap();
        let lights = crate::pets::content::catalog().event_gifts("lights");
        assert_eq!(sack.as_array().unwrap().len(), lights.len());
        assert_eq!(sack[0]["kind"].as_str(), Some(lights[0]));
        assert_eq!(d.garden.boxed.len(), lights.len());
        assert_eq!(
            sack_brought(&mut d, "2026-12-21", Some("lights"), NOW).unwrap(),
            json!([])
        );
    }

    // A letter is drawn in its writer's conversation, so it goes with the friend as the
    // conversation does; the year stays, so it is not written again.
    #[test]
    fn a_friend_who_leaves_takes_its_letters_and_notes_with_it() {
        let pet = |id: &str| json!({"id": id, "assetId": "a", "name": id, "size": 96, "x": 0.5, "y": 0.5});
        let mut d = yard(json!([pet("gone"), pet("stays")]));
        d.letters.write(2026, "gone", "hi", 1).unwrap();
        d.letters.write(2027, "stays", "hey", 2).unwrap();
        d.notes.keep("gone", "2026-01-01", "2026-04-11", 3).unwrap();
        d.notes.keep("stays", "2026-01-01", "2026-04-11", 3).unwrap();
        forget(&mut d, &chat::cli::CliManager::default(), "gone").unwrap();
        let gone = d.letters.of(2026).unwrap();
        assert_eq!((gone.friend.as_str(), gone.text.as_str()), ("", ""));
        assert_eq!(d.letters.of(2027).unwrap().text, "hey");
        assert_eq!(d.notes.0.iter().map(|n| n.cleared).collect::<Vec<_>>(), [true, false]);
    }

    fn friend_out(id: &str, out: bool) -> Value {
        json!({"id": id, "assetId": "a", "name": id, "size": 96, "x": 0.5, "y": 0.5, "onDesktop": out})
    }
    // 2027-01-15, after every day the tests name.
    const NOW: u64 = 1_800_000_000_000;

    // A pat on the desktop counts toward closeness as one in the yard does, within the same day's
    // caps, so a person who keeps the yard closed still grows closer and makes a gift's day.
    #[test]
    fn a_pat_on_the_desktop_counts_as_one_in_the_yard_does() {
        let mut d = yard(json!([friend_out("a", true)]));
        let day = "2026-10-10";
        let (first, changed) = desktop_pat(&mut d, "a", day, NOW).unwrap();
        assert!(changed);
        assert_eq!(first, json!({"points": 1, "level": 1, "up": false}));
        assert!(d.bonds.together_on("a", day), "a day a gift may come on");
        for _ in 0..20 {
            desktop_pat(&mut d, "a", day, NOW);
        }
        let (capped, changed) = desktop_pat(&mut d, "a", day, NOW).unwrap();
        assert_eq!(capped["points"], 10, "pats bring a day 10 at most, as in the yard");
        assert!(!changed, "a pat past the cap leaves nothing to save");
        assert!(
            desktop_pat(&mut d, "a", "2999-01-01", NOW).is_none(),
            "a day still to come counts nothing"
        );
        d.bonds.0.get_mut("a").unwrap().points = 59;
        let (up, _) = desktop_pat(&mut d, "a", "2026-10-11", NOW).unwrap();
        assert_eq!(
            up,
            json!({"points": 60, "level": 2, "up": true}),
            "the desktop hears of a level"
        );
    }

    // Only the backend says where a gift comes, so the yard and the desktop never both take it: out on
    // the desktop beside its friend while the yard is not seen and the friend is out there, else in
    // the yard. The closeness it brings is counted with it, and the desktop is told of a level too.
    #[test]
    fn a_gift_comes_out_on_the_desktop_only_while_the_yard_is_not_seen_and_its_friend_is_out_there() {
        let day = "2026-10-10";
        let spot = |_: &str, _: &crate::desktop::overlay::Item| Some((300.4, 640.0));
        let fresh = |out: bool| {
            let mut d = yard(json!([friend_out("a", out)]));
            d.bonds.befriend("a", "pat", day, 0).unwrap();
            d
        };
        let ask =
            |d: &mut AppData, seen: bool| everyday_gift(d, (0.3, 0.6), day, None, "a", NOW, Out { seen, spot: &spot });

        let mut d = fresh(true);
        let (answer, told) = ask(&mut d, true).unwrap();
        assert_eq!(
            (answer["desktop"].as_bool(), told),
            (Some(false), None),
            "the yard seen takes it"
        );
        assert!(!d.garden.decor[0].on_desktop);
        assert_eq!(
            (answer["kind"].as_str(), answer["boxed"].as_bool()),
            (Some("bench"), Some(false))
        );

        let mut d = fresh(false);
        let (answer, told) = ask(&mut d, false).unwrap();
        assert_eq!(
            (answer["desktop"].as_bool(), told),
            (Some(false), None),
            "a friend in the yard only"
        );
        assert!(!d.garden.decor[0].on_desktop);

        let mut d = fresh(true);
        let (answer, told) = ask(&mut d, false).unwrap();
        let gift = d.garden.decor[0].clone();
        assert_eq!(answer["desktop"], json!(true));
        assert!(gift.on_desktop, "out on the desktop, and in the yard too");
        assert_eq!(
            gift.desktop_position,
            Some(model::Pos { x: 300, y: 640 }),
            "beside its friend"
        );
        assert_eq!(
            told,
            Some(
                json!({"type": "brought", "petId": "a", "decorId": gift.id, "memento": false, "thanks": false, "level": null})
            )
        );
        assert_eq!(
            d.bonds.get("a").unwrap().points,
            1 + 5,
            "the gift's closeness came with it"
        );
        assert_eq!(
            (answer["up"].as_bool(), answer["level"].as_u64()),
            (Some(false), Some(1))
        );
        assert!(
            ask(&mut d, false).is_err(),
            "and no second one that day, wherever it would go"
        );

        // The yard full: it waits in the album, and the friend out there says so.
        let mut d = fresh(true);
        d.garden.decor = (0..12)
            .map(|i| crate::pets::garden::Decor {
                id: format!("l{i}"),
                kind: "lantern".into(),
                ..Default::default()
            })
            .collect();
        let (answer, told) = ask(&mut d, false).unwrap();
        assert_eq!(
            (answer["boxed"].as_bool(), answer["desktop"].as_bool()),
            (Some(true), Some(true))
        );
        assert_eq!(
            told.unwrap()["decorId"],
            Value::Null,
            "nothing comes out on the desktop"
        );
        assert!(d.garden.boxed.iter().all(|g| !g.on_desktop));

        // A level the gift's closeness reaches is told where the gift came.
        let mut d = fresh(true);
        d.bonds.0.get_mut("a").unwrap().points = 58;
        let (answer, told) = ask(&mut d, false).unwrap();
        assert_eq!(
            (answer["up"].as_bool(), answer["level"].as_u64()),
            (Some(true), Some(2))
        );
        assert_eq!(told.unwrap()["level"], 2);
    }

    // A thanks gift goes where an everyday one goes, and the desktop says which it is.
    #[test]
    fn a_thanks_gift_goes_out_to_its_friend_on_the_desktop_too() {
        let day = "2026-10-10";
        let spot = |_: &str, _: &crate::desktop::overlay::Item| None;
        let away = Out {
            seen: false,
            spot: &spot,
        };
        let mut d = yard(json!([friend_out("a", true)]));
        d.bonds.befriend("a", "pat", day, 0).unwrap();
        d.bonds.0.get_mut("a").unwrap().points = 60;
        let thanks = |d: &mut AppData, level| thanks_brought(d, "a", level, (0.3, 0.6), day, None, NOW, away);
        let (answer, told) = thanks(&mut d, 2).unwrap();
        let gift = &d.garden.decor[0];
        assert!(answer["desktop"].as_bool().unwrap() && gift.on_desktop);
        assert_eq!(
            gift.desktop_position, None,
            "no spot known: it comes out where things first do"
        );
        let told = told.unwrap();
        assert_eq!((told["thanks"].as_bool(), &told["level"]), (Some(true), &Value::Null));
        assert!(thanks(&mut d, 2).is_err(), "once a level");
        assert!(thanks(&mut d, 1).is_err(), "none for the first level");
    }
}
