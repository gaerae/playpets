// What the menus outside the page do: the tray's menu and, on macOS, the menu bar. Tauri hands
// every menu's clicks to one app-wide handler (main.rs), which comes here. Both open the
// yard on the part of the page that answers (the Settings tab, its About section, the update
// check), so the same words lead to the same place from either.
use crate::app::{Shared, lock, push_event, quit};
use crate::window;
use serde_json::{Value, json};
use tauri::{AppHandle, Manager};

/// A switch from the menu that could not be saved: the pages hear why (the change itself was already
/// shown), since no page asked and so none would get the error.
fn warn(app: &AppHandle, d: &mut crate::app::AppData, error: String) {
    d.warnings.push(error);
    crate::app::changed(app, d);
}

/// Runs a menu command from the tray or the menu bar. The menu bar's built-in items (copy, hide,
/// minimize…) are handled by macOS and arrive here only to be ignored.
pub fn act(app: &AppHandle, id: &str) {
    let open = |event: serde_json::Value| {
        window::show(app);
        push_event(app, &event);
    };
    match id {
        "open" => window::show(app),
        "controls" => open(json!({"type": "open-controls"})),
        "settings" => open(json!({"type": "open-panel", "panel": "settings"})),
        "friends" => open(json!({"type": "open-panel", "panel": "pet"})),
        "invite" => open(json!({"type": "open-panel", "panel": "invite"})),
        "play" => open(json!({"type": "open-play"})),
        "scene" => open(json!({"type": "open-scene"})),
        "about" => open(json!({"type": "open-panel", "panel": "settings", "section": "about"})),
        // The page shows the update when one was found, and checks on its Settings tab otherwise.
        "update" => open(json!({"type": "check-update"})),
        // The switches save to disk, which the main loop (where menu callbacks run) never waits for.
        "desktop" | "wander" | "grass" | "sound" => {
            let (app, id) = (app.clone(), id.to_string());
            tauri::async_runtime::spawn_blocking(move || {
                let state = app.state::<Shared>();
                let flipped = match id.as_str() {
                    "desktop" => crate::app::toggle_desktop(&app, lock(&state)).map(drop),
                    "wander" => crate::app::toggle_wander(&app, lock(&state)).map(drop),
                    "grass" => crate::app::toggle_grass(&app, lock(&state)).map(drop),
                    _ => crate::app::commit(&app, &state, |d| {
                        d.prefs.sound.on = !d.prefs.sound.on;
                        Ok(Value::Null)
                    })
                    .map(drop),
                };
                if let Err(e) = flipped {
                    warn(&app, &mut lock(&state), e);
                }
                // A check item ticks itself when clicked: the menu is built again from what is true.
                crate::tray::rebuild(&app);
            });
        }
        "alwaysOnTop" => {
            // Native confirmation needs the main loop to run; menu callbacks run on that loop.
            let app = app.clone();
            tauri::async_runtime::spawn_blocking(move || {
                let state = app.state::<Shared>();
                let on = !lock(&state).prefs.always_on_top;
                if let Err(e) = window::set_always_on_top(&app, on) {
                    warn(&app, &mut lock(&state), e);
                }
                crate::tray::rebuild(&app);
            });
        }
        "fit" => {
            // Leaving fullscreen needs the main loop to run; menu callbacks run on that loop.
            let app = app.clone();
            tauri::async_runtime::spawn_blocking(move || {
                if let Err(e) = window::show_fitted(&app) {
                    warn(&app, &mut lock(&app.state::<Shared>()), e);
                }
            });
        }
        "quit" => quit(app),
        // The tray's line for a friend whose coding agent needs the person (tray.rs): that friend.
        _ if id.starts_with("attention:") => open(json!({"type": "select", "petId": &id["attention:".len()..]})),
        _ => desktop_act(app, id),
    }
}

/// A choice in a right-click menu on the desktop: its menu id, its label, and whether it is checked
/// (None for a plain choice).
pub type Choice = (String, String, Option<bool>);

/// What a right click on the desktop offers: talking to a friend; for a flower in bloom with a
/// patch, blooming as one flower or as its patch; taking a friend, a decoration, a flower or a
/// planted tree off the desktop (it stays in the yard); and its size. None for what is not out there.
/// The Size submenu comes apart (size_choices); `rows` puts it above taking the thing in.
pub fn desktop_choices(d: &crate::app::AppData, id: &str) -> Option<(Vec<Choice>, Vec<Choice>)> {
    let name = |p: &crate::pets::model::Pet| crate::app::pet_name(d, p, &crate::i18n::t("chat.a_friend"));
    let choices = choices_for(&d.pets, &d.garden, id, name, crate::app::now_ms())?;
    Some((choices, size_choices(&d.pets, &d.garden, id)))
}

const SIZE_WORDS: [&str; 5] = ["size.xs", "size.s", "size.m", "size.l", "size.xl"];

/// The five sizes for a friend or a thing out on the desktop, the one it is checked, as the yard's
/// Size row names them (yard/resize.js); none for what is not out there.
fn size_choices(pets: &[crate::pets::model::Pet], garden: &crate::pets::garden::Garden, id: &str) -> Vec<Choice> {
    let out = pets.iter().any(|p| p.id == id && p.on_desktop)
        || garden.decor.iter().any(|g| g.id == id && g.on_desktop)
        || garden.plants.iter().any(|p| p.id == id && p.on_desktop)
        || garden.trees.iter().any(|t| t.id == id && t.on_desktop);
    let Some(now) = out.then(|| crate::pets::size_step(pets, garden, id)).flatten() else {
        return Vec::new();
    };
    SIZE_WORDS
        .iter()
        .enumerate()
        .map(|(step, word)| {
            (
                format!("desktop-size:{step}:{id}"),
                crate::i18n::t(word),
                Some(step == now),
            )
        })
        .collect()
}

/// The step and the id a Size choice names (size_choices); none for any other.
fn size_choice(choice: &str) -> Option<(usize, &str)> {
    let (step, id) = choice.strip_prefix("desktop-size:")?.split_once(':')?;
    let step: usize = step.parse().ok()?;
    (step < SIZE_WORDS.len() && !id.is_empty()).then_some((step, id))
}

fn choices_for(
    pets: &[crate::pets::model::Pet],
    garden: &crate::pets::garden::Garden,
    id: &str,
    name: impl Fn(&crate::pets::model::Pet) -> String,
    now: u64,
) -> Option<Vec<Choice>> {
    use crate::i18n::{t, tr};
    use crate::pets::content::catalog;
    let take_in = (format!("desktop-in:{id}"), t("desktop.take_in"), None);
    if let Some(p) = pets.iter().find(|p| p.id == id && p.on_desktop) {
        return Some(vec![
            (
                format!("desktop-talk:{id}"),
                tr("desktop.talk", &[("name", &name(p))]),
                None,
            ),
            take_in,
        ]);
    }
    if let Some(p) = garden.plants.iter().find(|p| p.id == id && p.on_desktop) {
        let bloomed = now.saturating_sub(p.planted) >= catalog().bloom_after_ms();
        if bloomed && catalog().patch(&p.kind).is_some() {
            return Some(vec![
                (format!("desktop-one:{id}"), t("desktop.one_bloom"), Some(p.single)),
                (format!("desktop-patch:{id}"), t("desktop.patch"), Some(!p.single)),
                take_in,
            ]);
        }
    }
    // A snowman has things to wear: the yard opens its tray, as it does after a build.
    if let Some(g) = garden.decor.iter().find(|g| g.id == id && g.on_desktop)
        && !catalog().dress_of(&g.kind).is_empty()
    {
        return Some(vec![(format!("desktop-dress:{id}"), t("desktop.dress"), None), take_in]);
    }
    // The Christmas tree is decorated in the yard, opened from its menu here as there.
    if garden
        .decor
        .iter()
        .any(|g| g.id == id && g.on_desktop && g.kind == "xmas_tree")
    {
        return Some(vec![
            (format!("desktop-decorate:{id}"), t("desktop.decorate"), None),
            take_in,
        ]);
    }
    let out = garden.decor.iter().any(|g| g.id == id && g.on_desktop)
        || garden.plants.iter().any(|p| p.id == id && p.on_desktop)
        || garden.trees.iter().any(|t| t.id == id && t.on_desktop);
    out.then(|| vec![take_in])
}

/// What a right click on a grass end offers: the whole floor again, or none.
pub fn grass_choices() -> Vec<Choice> {
    use crate::i18n::t;
    vec![
        ("grass-full".to_string(), t("desktop.grass_full"), None),
        ("grass-off".to_string(), t("desktop.grass_off"), None),
    ]
}

/// A line of a desktop menu: a choice, or the Size submenu of its five steps.
#[derive(Debug)]
enum Row<'a> {
    One(&'a Choice),
    Size(&'a [Choice]),
}

/// The lines in order: a thing's own choices, then its size, and taking it off the desktop (its
/// last choice) always at the foot, where a person looks to put a thing away.
fn rows<'a>(choices: &'a [Choice], sizes: &'a [Choice]) -> Vec<Row<'a>> {
    let mut rows: Vec<Row> = choices.iter().map(Row::One).collect();
    if !sizes.is_empty() {
        rows.insert(rows.len().saturating_sub(1), Row::Size(sizes));
    }
    rows
}

/// A label for a native menu: muda reads a single `&` as a key mnemonic and drops it (on macOS
/// too), so one written in a label or a friend's name is doubled to show as itself.
pub fn menu_text(text: impl AsRef<str>) -> String {
    text.as_ref().replace('&', "&&")
}

/// Shows `choices` where the pointer is, over the overlay window `label`, with `sizes` as a Size
/// submenu above the last choice when there are any (rows).
pub fn pop_desktop_menu(app: &AppHandle, label: &str, choices: &[Choice], sizes: &[Choice]) -> tauri::Result<()> {
    use tauri::menu::{CheckMenuItem, IsMenuItem, Menu, MenuItem, Submenu};
    let Some(win) = app.get_webview_window(label) else {
        return Ok(());
    };
    let item = |(id, text, checked): &Choice| -> tauri::Result<Box<dyn IsMenuItem<tauri::Wry>>> {
        Ok(match checked {
            Some(on) => Box::new(CheckMenuItem::with_id(
                app,
                id,
                menu_text(text),
                true,
                *on,
                None::<&str>,
            )?),
            None => Box::new(MenuItem::with_id(app, id, menu_text(text), true, None::<&str>)?),
        })
    };
    let menu = Menu::new(app)?;
    for row in rows(choices, sizes) {
        match row {
            Row::One(choice) => menu.append(item(choice)?.as_ref())?,
            Row::Size(steps) => {
                let size = Submenu::new(app, menu_text(crate::i18n::t("desktop.size")), true)?;
                for choice in steps {
                    size.append(item(choice)?.as_ref())?;
                }
                menu.append(&size)?;
            }
        }
    }
    win.popup_menu(&menu)
}

/// A choice from the desktop's right-click menu (desktop_choices).
fn desktop_act(app: &AppHandle, id: &str) {
    if let Some(pet) = id.strip_prefix("desktop-talk:") {
        window::show(app);
        push_event(app, &json!({"type": "select", "petId": pet}));
    } else if let Some(item) = id.strip_prefix("desktop-dress:") {
        window::show(app);
        push_event(app, &json!({"type": "dress", "id": item}));
    } else if id.starts_with("desktop-decorate:") {
        window::show(app);
        push_event(app, &json!({"type": "decorate"}));
    } else if let Some((step, item)) = size_choice(id) {
        // The yard's Size row saves the same way (setScale, updatePet); the overlay keeps the feet.
        let (app, item) = (app.clone(), item.to_string());
        tauri::async_runtime::spawn_blocking(move || {
            let state = app.state::<Shared>();
            let mut d = lock(&state);
            let crate::app::AppData { pets, garden, .. } = &mut *d;
            let done = crate::pets::resize(pets, garden, &item, step).and_then(|()| crate::app::show_and_save(&app, d));
            if let Err(e) = done {
                warn(&app, &mut lock(&state), e);
            }
        });
    } else if let Some(item) = id.strip_prefix("desktop-in:") {
        // Saved off the main loop, as the switches are (`act`).
        let (app, item) = (app.clone(), item.to_string());
        tauri::async_runtime::spawn_blocking(move || {
            let state = app.state::<Shared>();
            if let Err(e) = crate::app::put_on_desktop(&app, lock(&state), &item, false) {
                warn(&app, &mut lock(&state), e);
            }
        });
    } else if let Some((item, single)) = id
        .strip_prefix("desktop-one:")
        .map(|item| (item, true))
        .or_else(|| id.strip_prefix("desktop-patch:").map(|item| (item, false)))
    {
        // The flower's box changes with it; the overlay keeps its feet where they stood.
        let (app, item) = (app.clone(), item.to_string());
        tauri::async_runtime::spawn_blocking(move || {
            let state = app.state::<Shared>();
            let mut d = lock(&state);
            let done = d
                .garden
                .set_single(&item, single)
                .and_then(|()| crate::app::show_and_save(&app, d));
            if let Err(e) = done {
                warn(&app, &mut lock(&state), e);
            }
        });
    } else if id == "grass-full" || id == "grass-off" {
        let (app, full) = (app.clone(), id == "grass-full");
        tauri::async_runtime::spawn_blocking(move || {
            let state = app.state::<Shared>();
            let d = lock(&state);
            // The menu stayed open a while: only what is still true is done.
            if !d.prefs.grass {
                return;
            }
            let done = if full {
                crate::app::keep_grass(&app, d, crate::desktop::grass::Span::default())
            } else {
                crate::app::toggle_grass(&app, d).map(drop)
            };
            if let Err(e) = done {
                warn(&app, &mut lock(&state), e);
            }
            crate::tray::rebuild(&app);
        });
    }
}

/// The macOS menu bar in the app's language: the app menu (About, Check for Updates, Settings,
/// hiding, Quit), Edit (so text fields keep cut, copy and paste) and Window.
#[cfg(target_os = "macos")]
pub fn app_menu(
    app: &AppHandle,
    friends: bool,
    desktop: bool,
    always_on_top: bool,
    sound: bool,
) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem as P, Submenu};
    let t = |key: &str| menu_text(crate::i18n::t(key));
    let item = |id: &str, key: &str, accel: Option<&str>| MenuItem::with_id(app, id, t(key), true, accel);
    let line = || P::separator(app);
    let text = |key: &str| Some(t(key));
    let app_menu = Submenu::with_items(
        app,
        "PlayPets",
        true,
        &[
            &item("about", "menu.about", None)?,
            &line()?,
            &item("update", "menu.update", None)?,
            &item("settings", "menu.settings", Some("CmdOrCtrl+,"))?,
            &line()?,
            &P::hide(app, text("menu.hide").as_deref())?,
            &P::hide_others(app, text("menu.hide_others").as_deref())?,
            &P::show_all(app, text("menu.show_all").as_deref())?,
            &line()?,
            &item("quit", "menu.quit", Some("CmdOrCtrl+Q"))?,
        ],
    )?;
    let edit = Submenu::with_items(
        app,
        t("menu.edit"),
        true,
        &[
            &P::undo(app, text("menu.undo").as_deref())?,
            &P::redo(app, text("menu.redo").as_deref())?,
            &line()?,
            &P::cut(app, text("menu.cut").as_deref())?,
            &P::copy(app, text("menu.copy").as_deref())?,
            &P::paste(app, text("menu.paste").as_deref())?,
            &P::select_all(app, text("menu.select_all").as_deref())?,
        ],
    )?;
    // View: the panels, the two ways of showing friends and the yard's sounds, with the keys a Mac user expects.
    // The switches have nothing to show without a friend, so they are greyed then, as menu bar
    // items are (the tray leaves them out instead).
    let switch =
        |id: &str, key: &str, accel: &str, on: bool| CheckMenuItem::with_id(app, id, t(key), friends, on, Some(accel));
    let view = Submenu::with_items(
        app,
        t("menu.view"),
        true,
        &[
            &item("controls", "menu.controls", Some("CmdOrCtrl+Shift+P"))?,
            &line()?,
            &item("friends", "menu.friends", Some("CmdOrCtrl+1"))?,
            &item("invite", "menu.invite", Some("CmdOrCtrl+2"))?,
            &item("play", "menu.play", Some("CmdOrCtrl+3"))?,
            &item("scene", "menu.scene", Some("CmdOrCtrl+4"))?,
            &line()?,
            &CheckMenuItem::with_id(
                app,
                "alwaysOnTop",
                t("tray.alwaysOnTop"),
                true,
                always_on_top,
                Some("CmdOrCtrl+Shift+M"),
            )?,
            &switch("desktop", "tray.desktop", "CmdOrCtrl+Shift+D", desktop)?,
            &line()?,
            // The yard's sounds play with or without friends, so this one is never greyed.
            &CheckMenuItem::with_id(app, "sound", t("menu.sound"), true, sound, Some("CmdOrCtrl+Shift+S"))?,
        ],
    )?;
    let window_menu = Submenu::with_items(
        app,
        t("menu.window"),
        true,
        &[
            &item("fit", "tray.fit", Some("CmdOrCtrl+0"))?,
            &P::minimize(app, text("menu.minimize").as_deref())?,
            &P::close_window(app, text("menu.close").as_deref())?,
        ],
    )?;
    Menu::with_items(app, &[&app_menu, &edit, &view, &window_menu])
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pets::garden::{Decor, Garden};
    use crate::pets::model::create_pet;

    fn choices_at(pets: &[crate::pets::model::Pet], garden: &Garden, id: &str, now: u64) -> Option<Vec<Choice>> {
        choices_for(pets, garden, id, |_| "Miso".into(), now)
    }

    #[test]
    fn a_snowman_on_the_desktop_can_be_dressed_from_its_menu() {
        // The tray only shows after a build; a right click finds it any time, in the yard as here.
        let mut garden = Garden::default();
        for (id, kind) in [("sm", "snowman"), ("bench", "bench")] {
            garden.decor.push(Decor {
                id: id.into(),
                kind: kind.into(),
                on_desktop: true,
                ..Decor::default()
            });
        }
        let ids =
            |id: &str| choices_at(&[], &garden, id, 0).map(|c| c.into_iter().map(|(id, ..)| id).collect::<Vec<_>>());
        assert_eq!(ids("sm").unwrap(), ["desktop-dress:sm", "desktop-in:sm"]);
        assert_eq!(
            ids("bench").unwrap(),
            ["desktop-in:bench"],
            "only what has things to wear"
        );
        let dress = &choices_at(&[], &garden, "sm", 0).unwrap()[0];
        assert_eq!(dress.1, crate::i18n::t("desktop.dress"));
    }

    #[test]
    fn a_christmas_tree_on_the_desktop_is_decorated_from_its_menu() {
        // As in the yard: everything is handled from its menu, the tree's decorating too.
        let mut garden = Garden::default();
        garden.decor.push(Decor {
            id: "x".into(),
            kind: "xmas_tree".into(),
            on_desktop: true,
            ..Decor::default()
        });
        let choices = choices_at(&[], &garden, "x", 0).unwrap();
        let ids: Vec<&str> = choices.iter().map(|(id, ..)| id.as_str()).collect();
        assert_eq!(ids, ["desktop-decorate:x", "desktop-in:x"]);
        assert_eq!(choices[0].1, crate::i18n::t("desktop.decorate"));
    }

    #[test]
    fn a_right_click_on_the_grass_spreads_it_again_or_rolls_it_up() {
        let choices = grass_choices();
        let ids: Vec<&str> = choices.iter().map(|(id, ..)| id.as_str()).collect();
        assert_eq!(ids, ["grass-full", "grass-off"]);
        for (id, label, _) in &choices {
            assert!(!label.starts_with("desktop."), "{id} has its words");
        }
    }

    #[test]
    fn a_right_click_on_the_desktop_talks_to_a_friend_or_takes_a_thing_off_it() {
        let mut miso = create_pet("white", &[]).unwrap();
        miso.id = "miso".into();
        miso.on_desktop = true;
        let mut garden = Garden::default();
        for (id, out) in [("bench", true), ("tent", false)] {
            garden.decor.push(Decor {
                id: id.into(),
                kind: id.into(),
                on_desktop: out,
                ..Decor::default()
            });
        }
        let pets = vec![miso];
        let ids = |id: &str| {
            choices_for(&pets, &garden, id, |_| "Miso".into(), 0)
                .map(|c| c.into_iter().map(|(id, ..)| id).collect::<Vec<_>>())
        };
        assert_eq!(ids("miso").unwrap(), ["desktop-talk:miso", "desktop-in:miso"]);
        assert!(
            choices_for(&pets, &garden, "miso", |_| "Miso".into(), 0).unwrap()[0]
                .1
                .contains("Miso")
        );
        assert_eq!(ids("bench").unwrap(), ["desktop-in:bench"]);
        assert_eq!(ids("tent"), None, "only what is out there");
        assert_eq!(ids("nobody"), None);
        // A flower or a planted tree out there is taken in as a gift is.
        let taken_in = |garden: &Garden, id: &str| {
            choices_for(&pets, garden, id, |_| "Miso".into(), 0)
                .map(|c| c.into_iter().map(|(id, ..)| id).collect::<Vec<_>>())
        };
        garden.seeds = 1;
        garden.plant("tulip", 0.5, 0.5, 1).unwrap();
        garden.plants[0].id = "tulip".into();
        assert_eq!(taken_in(&garden, "tulip"), None, "only once it is out");
        garden.plants[0].on_desktop = true;
        garden.trees.push(crate::pets::discovery::Tree {
            id: "cherry".into(),
            world: "meadow".into(),
            kind: "cherry".into(),
            x: 0.5,
            y: 0.5,
            planted: 1,
            stage: 2,
            matured: true,
            on_desktop: true,
            desktop_position: None,
            scale: crate::pets::Scale::default(),
        });
        assert_eq!(taken_in(&garden, "tulip").unwrap(), ["desktop-in:tulip"]);
        assert_eq!(taken_in(&garden, "cherry").unwrap(), ["desktop-in:cherry"]);
        // In bloom, a flower with a patch also blooms as one flower or as its patch: the one it is
        // now is checked.
        garden.plants[0].planted = 0;
        let bloom = crate::pets::content::catalog().bloom_after_ms();
        let tulip = choices_at(&pets, &garden, "tulip", bloom).unwrap();
        let shown: Vec<_> = tulip.iter().map(|(id, _, on)| (id.as_str(), *on)).collect();
        assert_eq!(
            shown,
            [
                ("desktop-one:tulip", Some(false)),
                ("desktop-patch:tulip", Some(true)),
                ("desktop-in:tulip", None)
            ]
        );
        garden.plants[0].single = true;
        assert_eq!(choices_at(&pets, &garden, "tulip", bloom).unwrap()[0].2, Some(true));
        assert_eq!(
            choices_at(&pets, &garden, "tulip", bloom - 1).unwrap().len(),
            1,
            "not before it blooms"
        );
    }

    #[test]
    fn a_right_click_on_the_desktop_offers_five_sizes_with_the_one_it_is_checked() {
        // The yard's Size row (yard/resize.js) has no native counterpart, so the desktop names its
        // five steps in a submenu (placed above Take off the desktop by `rows`).
        let mut miso = create_pet("white", &[]).unwrap();
        miso.id = "miso".into();
        miso.on_desktop = true;
        miso.size = 160.0;
        let mut garden = Garden::default();
        for (id, out) in [("bench", true), ("tent", false)] {
            garden.decor.push(Decor {
                id: id.into(),
                kind: id.into(),
                on_desktop: out,
                ..Decor::default()
            });
        }
        let pets = vec![miso];
        let sizes = size_choices(&pets, &garden, "miso");
        let ids: Vec<&str> = sizes.iter().map(|(id, ..)| id.as_str()).collect();
        assert_eq!(
            ids,
            [
                "desktop-size:0:miso",
                "desktop-size:1:miso",
                "desktop-size:2:miso",
                "desktop-size:3:miso",
                "desktop-size:4:miso"
            ]
        );
        let checked: Vec<_> = sizes.iter().map(|(.., on)| *on).collect();
        assert_eq!(
            checked,
            [Some(false), Some(false), Some(false), Some(true), Some(false)]
        );
        for ((_, label, _), key) in sizes.iter().zip(["size.xs", "size.s", "size.m", "size.l", "size.xl"]) {
            assert_eq!(label, &crate::i18n::t(key));
            assert_ne!(label, key, "{key} has its words");
        }
        assert_ne!(crate::i18n::t("desktop.size"), "desktop.size");
        assert_eq!(size_choices(&pets, &garden, "bench")[2].2, Some(true), "Medium");
        assert!(
            size_choices(&pets, &garden, "tent").is_empty(),
            "only what is out there"
        );
        assert!(size_choices(&pets, &garden, "nobody").is_empty());

        assert_eq!(size_choice("desktop-size:3:miso"), Some((3, "miso")));
        assert_eq!(size_choice("desktop-size:0:gift-1:2"), Some((0, "gift-1:2")));
        for wrong in [
            "desktop-size:5:miso",
            "desktop-size:x:miso",
            "desktop-size:3:",
            "desktop-in:miso",
        ] {
            assert_eq!(size_choice(wrong), None, "{wrong}");
        }
    }

    #[test]
    fn taking_a_thing_off_the_desktop_stays_the_last_line_under_its_size() {
        let choice = |id: &str| (id.to_string(), id.to_string(), None);
        let own = [choice("desktop-talk:miso"), choice("desktop-in:miso")];
        let sizes = [choice("desktop-size:0:miso"), choice("desktop-size:1:miso")];
        let shown = |rows: Vec<Row>| {
            rows.iter()
                .map(|row| match row {
                    Row::One((id, ..)) => id.clone(),
                    Row::Size(steps) => format!("size({})", steps.len()),
                })
                .collect::<Vec<_>>()
        };
        assert_eq!(
            shown(rows(&own, &sizes)),
            ["desktop-talk:miso", "size(2)", "desktop-in:miso"]
        );
        assert_eq!(shown(rows(&own, &[])), ["desktop-talk:miso", "desktop-in:miso"]);
        let grass = grass_choices();
        assert_eq!(
            shown(rows(&grass, &[])),
            ["grass-full", "grass-off"],
            "the grass has no size"
        );
    }

    // muda (the native menus) reads a single "&" as a key mnemonic and drops it, on macOS too: the
    // English View menu read "Friends  settings". This is its rule, as in its own test.
    fn shown_by_muda(label: &str) -> String {
        let mut out = String::new();
        let mut chars = label.chars().peekable();
        while let Some(c) = chars.next() {
            match c {
                '&' if chars.peek() == Some(&'&') => {
                    chars.next();
                    out.push('&');
                }
                '&' => {}
                _ => out.push(c),
            }
        }
        out
    }

    #[test]
    fn a_menu_shows_an_ampersand_as_written() {
        for text in ["Friends & settings", "Place & atmosphere", "Tom && Jerry", "&", "plain"] {
            assert_eq!(shown_by_muda(&menu_text(text)), text);
        }
    }
}
