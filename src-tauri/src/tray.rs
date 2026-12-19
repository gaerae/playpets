// The tray icon and its menu, and the words outside the page (window title, tray) that follow
// the app's language. The menu follows the platforms' guidance for such icons: switches carry a
// check mark rather than changing their words, an item that does not apply is left out rather
// than greyed, and the icon says quietly, with a small mark, when a coding agent waits for the
// person or ran into trouble.
use crate::app::{AppData, Shared, lock, pet_name};
use crate::i18n;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use tauri::image::Image;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager};

/// What the tray shows, as the app's state has it.
#[derive(Clone, PartialEq, Default)]
pub struct Snapshot {
    friends: bool,
    desktop: bool,
    wander: bool,
    /// The grass under what is out on the desktop (desktop/grass.rs).
    grass: bool,
    /// The yard's sounds are on (shared by the tray and macOS View menu).
    sound: bool,
    always_on_top: bool,
    /// A friend whose coding agent needs the person.
    attention: Option<Attention>,
}

/// A friend whose coding agent needs the person: its state ("waiting" or "error"), name and id.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Attention {
    state: String,
    name: String,
    pet: String,
}

/// A finished agent's trouble stops counting after this long, as in the yard (src/core/status.js).
const FADE_MS: u64 = 30 * 60 * 1000;

pub fn snapshot(d: &AppData) -> Snapshot {
    let now = crate::app::now_ms();
    let state_of = |id: &str| {
        let s = d.statuses.get(id)?;
        if s.source == crate::app::Source::Chat {
            return None;
        }
        let state = s.state.as_str();
        (state == "waiting" || (state == "error" && now.saturating_sub(s.at) < FADE_MS)).then(|| state.to_string())
    };
    // Waiting comes first: it is the one the person can answer.
    let attention = ["waiting", "error"].iter().find_map(|wanted| {
        d.pets
            .iter()
            .find(|p| state_of(&p.id).as_deref() == Some(*wanted))
            .map(|p| Attention {
                state: wanted.to_string(),
                name: pet_name(d, p, ""),
                pet: p.id.clone(),
            })
    });
    Snapshot {
        friends: !d.pets.is_empty(),
        desktop: crate::app::desktop_on(d),
        wander: d.prefs.wander,
        grass: d.prefs.grass,
        sound: d.prefs.sound.on,
        always_on_top: d.prefs.always_on_top,
        attention,
    }
}

/// Brings the tray in line with the state. Safe to call holding the state lock: menus are built on
/// the main thread, so this only queues the work there.
pub fn refresh(app: &AppHandle, snap: Snapshot) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || apply(&handle, snap));
}

/// The menu as last built: the state, the update found, the language.
type Shown = (Snapshot, Option<crate::update::Waiting>, &'static str);
static SHOWN: Mutex<Option<Shown>> = Mutex::new(None);

fn apply(app: &AppHandle, snap: Snapshot) {
    let Some(tray) = app.tray_by_id("tray") else { return };
    let key = (snap.clone(), crate::update::waiting(app), i18n::current().code());
    let mut shown = crate::app::hold(&SHOWN);
    if shown.as_ref() == Some(&key) {
        return;
    }
    let attention_changed = shown.as_ref().map(|s| &s.0.attention) != Some(&snap.attention);
    if let Ok(menu) = menu(app, &key) {
        let _ = tray.set_menu(Some(menu));
    }
    let _ = tray.set_tooltip(Some(tooltip(&snap)));
    if attention_changed {
        let state = snap.attention.as_ref().map(|a| a.state.as_str());
        let _ = tray.set_icon(Some(icon(state)));
    }
    // The macOS menu bar's View menu has the same switches, so it follows the same state.
    #[cfg(target_os = "macos")]
    if let Ok(bar) = crate::menu::app_menu(app, snap.friends, snap.desktop, snap.always_on_top, snap.sound) {
        let _ = app.set_menu(bar);
    }
    *shown = Some(key);
}

/// One line of the menu: an item by its id, with its check mark if it is a switch, the friend who
/// needs the person, or a separator.
#[derive(Debug, PartialEq)]
enum Line {
    Item(&'static str, Option<bool>),
    Attention,
    Separator,
}

/// The friend whose agent needs the person, if one does (it opens that friend), then the yard, then
/// the desktop's switches, then this window and its sound, then a found update, settings and
/// quitting. The tray opens the yard rather than every place in it: friends, inviting, play and the
/// place live in the yard's dock and menus, checking for updates and about in Settings (and the
/// macOS menu bar). A group with nothing in it leaves no line.
fn lines(snap: &Snapshot, found: Option<&crate::update::Waiting>) -> Vec<Line> {
    use Line::{Item, Separator};
    let mut lines = Vec::new();
    if snap.attention.is_some() {
        lines.extend([Line::Attention, Separator]);
    }
    lines.extend([Item("open", None), Separator]);
    if snap.friends {
        lines.push(Item("desktop", Some(snap.desktop)));
        if snap.desktop {
            lines.push(Item("wander", Some(snap.wander)));
            lines.push(Item("grass", Some(snap.grass)));
        }
        lines.push(Separator);
    }
    lines.extend([
        Item("sound", Some(snap.sound)),
        Item("alwaysOnTop", Some(snap.always_on_top)),
        Item("fit", None),
        Separator,
    ]);
    if found.is_some() {
        lines.push(Item("update", None));
    }
    lines.extend([Item("settings", None), Item("quit", None)]);
    lines
}

/// The items the macOS menu bar has as well, said in its words so one sentence has one key.
const SHARED: [&str; 4] = ["sound", "settings", "update", "quit"];

fn key(id: &str) -> String {
    if SHARED.contains(&id) {
        format!("menu.{id}")
    } else {
        format!("tray.{id}")
    }
}

/// The update item: once an update is known it says so, naming its version where one is known.
fn update_text(lang: i18n::Lang, found: Option<&crate::update::Waiting>) -> String {
    match found {
        Some(crate::update::Waiting::Version(version)) => {
            i18n::tr_in(lang, "tray.update_to", &[("version", &format!("v{version}"))])
        }
        Some(crate::update::Waiting::InStore) => i18n::t_in(lang, "tray.update_store"),
        None => i18n::t_in(lang, &key("update")),
    }
}

/// A menu item's id: the friend's line carries the friend (menu.rs `act` opens it).
fn item_id(line: &Line, snap: &Snapshot) -> String {
    match (line, &snap.attention) {
        (Line::Attention, Some(a)) => format!("attention:{}", a.pet),
        (Line::Item(id, _), _) => id.to_string(),
        _ => String::new(),
    }
}

/// The friend's line, as the tooltip says it: its name and what its agent is doing.
fn attention_text(lang: i18n::Lang, a: &Attention) -> String {
    format!("{} · {}", a.name, i18n::t_in(lang, &format!("tray.state_{}", a.state)))
}

fn menu(app: &AppHandle, (snap, found, _): &Shown) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::new(app)?;
    for line in lines(snap, found.as_ref()) {
        if line == Line::Attention {
            if let Some(a) = &snap.attention {
                let text = attention_text(i18n::current(), a);
                menu.append(&MenuItem::with_id(
                    app,
                    item_id(&line, snap),
                    crate::menu::menu_text(text),
                    true,
                    None::<&str>,
                )?)?;
            }
            continue;
        }
        let Line::Item(id, check) = line else {
            menu.append(&PredefinedMenuItem::separator(app)?)?;
            continue;
        };
        let text = crate::menu::menu_text(match id {
            "update" => update_text(i18n::current(), found.as_ref()),
            _ => i18n::t(&key(id)),
        });
        match check {
            Some(on) => menu.append(&CheckMenuItem::with_id(app, id, text, true, on, None::<&str>)?)?,
            None => menu.append(&MenuItem::with_id(app, id, text, true, None::<&str>)?)?,
        }
    }
    Ok(menu)
}

/// For the e2e scenario: the menu as last built, as `id` or `id:on` / `id:off`, separators as `-`,
/// and the tooltip.
pub fn e2e_state() -> serde_json::Value {
    let shown = crate::app::hold(&SHOWN);
    let Some((snap, found, _)) = shown.as_ref() else {
        return serde_json::Value::Null;
    };
    let items: Vec<String> = lines(snap, found.as_ref())
        .into_iter()
        .map(|line| match line {
            Line::Item(id, None) => id.to_string(),
            Line::Item(id, Some(on)) => format!("{id}:{}", if on { "on" } else { "off" }),
            Line::Attention => "attention".into(),
            Line::Separator => "-".into(),
        })
        .collect();
    serde_json::json!({"items": items, "tooltip": tooltip(snap)})
}

/// The app's name, and on a second line the friend whose agent needs the person.
fn tooltip(snap: &Snapshot) -> String {
    let title = i18n::t("app.title");
    match &snap.attention {
        Some(a) => format!("{title}\n{}", attention_text(i18n::current(), a)),
        None => title,
    }
}

/// Clover uses the same illustrated face as the app icon on every platform.
/// A separated corner mark keeps agent attention visible at menu-bar size.
fn icon(state: Option<&str>) -> Image<'static> {
    let bytes = include_bytes!("../icons/tray.png").as_slice();
    let base = Image::from_bytes(bytes).expect("the tray icon is a PNG");
    let color = match state {
        Some("waiting") => [0x4a, 0x9b, 0xd6],
        Some("error") => [0xd9, 0x53, 0x4f],
        _ => return base.to_owned(),
    };
    let (w, h) = (base.width(), base.height());
    let pixels = with_mark(base.rgba(), w, h, color);
    Image::new_owned(pixels, w, h)
}

/// The icon's pixels with a dot (and a white ring around it) in the bottom-right corner.
fn with_mark(rgba: &[u8], w: u32, h: u32, color: [u8; 3]) -> Vec<u8> {
    let mut px = rgba.to_vec();
    let size = w.min(h) as f64;
    let (r, ring) = (size * 0.2, size * 0.27);
    let (cx, cy) = (w as f64 - ring, h as f64 - ring);
    for y in 0..h {
        for x in 0..w {
            let d = ((x as f64 + 0.5 - cx).powi(2) + (y as f64 + 0.5 - cy).powi(2)).sqrt();
            let paint = if d <= r {
                [color[0], color[1], color[2]]
            } else if d <= ring {
                [255, 255, 255]
            } else {
                continue;
            };
            let i = ((y * w + x) * 4) as usize;
            px[i..i + 4].copy_from_slice(&[paint[0], paint[1], paint[2], 255]);
        }
    }
    px
}

/// The menu built again even if nothing seems to have changed (after a check item ticked itself).
pub fn rebuild(app: &AppHandle) {
    *crate::app::hold(&SHOWN) = None;
    retitle(app);
}

/// Everything outside the page that carries words: the window title, the tray and (with it) the
/// macOS menu bar.
/// Never called holding the state lock (it reads the state).
pub fn retitle(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.set_title(&i18n::t("app.title"));
    }
    if let Some(state) = app.try_state::<Shared>() {
        let snap = snapshot(&lock(&state));
        refresh(app, snap);
    }
}

/// When the latest agent error fades, and whether a thread is waiting for it.
static FADE_AT: AtomicU64 = AtomicU64::new(0);
static FADING: AtomicBool = AtomicBool::new(false);

/// An agent's error stops counting after `FADE_MS`, and nothing else may redraw the tray by
/// then: it looks once more when that time has passed. One thread waits for the latest error,
/// however many come.
pub fn fade_later(app: &AppHandle) {
    FADE_AT.store(crate::app::now_ms() + FADE_MS + 1000, Ordering::SeqCst);
    if FADING.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        loop {
            let wait = FADE_AT.load(Ordering::SeqCst).saturating_sub(crate::app::now_ms());
            if wait > 0 {
                std::thread::sleep(std::time::Duration::from_millis(wait));
                continue;
            }
            FADING.store(false, Ordering::SeqCst);
            // An error that came as this one ended, with no thread of its own, is waited for here.
            if FADE_AT.load(Ordering::SeqCst) <= crate::app::now_ms() || FADING.swap(true, Ordering::SeqCst) {
                break;
            }
        }
        retitle(&app);
    });
}

pub fn build(app: &tauri::App) -> tauri::Result<()> {
    let snap = snapshot(&lock(&app.state::<Shared>()));
    let builder = TrayIconBuilder::with_id("tray")
        .tooltip(tooltip(&snap))
        // Drawn in its own colours on every system, not as a macOS template.
        .icon(icon(None))
        // Its items are handled with the menu bar's, by the app-wide handler (main.rs, menu::act).
        .menu(&Menu::new(app)?);
    // Windows: a left click opens the yard and the menu is on the right button, as the system's
    // own icons do. macOS and Linux show the menu on a click.
    #[cfg(windows)]
    let builder = builder
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            use tauri::tray::{MouseButton, MouseButtonState, TrayIconEvent};
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                crate::window::show(tray.app_handle());
            }
        });
    builder.build(app)?;
    apply(app.handle(), snap);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{Attention, Line, SHARED, Snapshot, attention_text, i18n, item_id, key, lines, update_text, with_mark};

    fn ids(snap: &Snapshot, found: Option<&crate::update::Waiting>) -> Vec<String> {
        lines(snap, found)
            .into_iter()
            .map(|l| match l {
                Line::Item(id, None) => id.into(),
                Line::Item(id, Some(on)) => format!("{id}:{on}"),
                Line::Attention => "attention".into(),
                Line::Separator => "-".into(),
            })
            .collect()
    }

    // The tray is not a launcher (Windows notification area guidelines): it opens the yard, holds
    // the switches that work without it and leaves the rest to the yard and settings.
    #[test]
    fn the_tray_opens_the_yard_holds_the_switches_and_quits() {
        let none = Snapshot::default();
        assert_eq!(
            ids(&none, None),
            [
                "open",
                "-",
                "sound:false",
                "alwaysOnTop:false",
                "fit",
                "-",
                "settings",
                "quit"
            ],
            "sound and the window remain available without a friend, with no empty group"
        );
        let friends = Snapshot {
            friends: true,
            always_on_top: true,
            ..Default::default()
        };
        assert_eq!(
            ids(&friends, None),
            [
                "open",
                "-",
                "desktop:false",
                "-",
                "sound:false",
                "alwaysOnTop:true",
                "fit",
                "-",
                "settings",
                "quit"
            ],
            "strolling and the grass wait for desktop mode"
        );
        let desk = Snapshot {
            friends: true,
            desktop: true,
            wander: true,
            grass: true,
            ..Default::default()
        };
        assert_eq!(
            ids(&desk, None)[2..5],
            ["desktop:true", "wander:true", "grass:true"],
            "the desktop's switches stand together, strolling and the grass under it"
        );
        for gone in ["friends", "invite", "play", "scene", "about"] {
            assert!(
                !ids(&desk, None).contains(&gone.to_string()),
                "{gone} lives in the yard"
            );
        }
    }

    // Checking for an update is in Settings; the tray says so only once one is found.
    #[test]
    fn an_update_shows_only_once_one_is_found() {
        let found = crate::update::Waiting::Version("1.2.3".into());
        let with = ids(&Snapshot::default(), Some(&found));
        assert_eq!(with[with.len() - 3..], ["update", "settings", "quit"]);
        assert!(!ids(&Snapshot::default(), None).contains(&"update".to_string()));
    }

    // The icon's mark says a friend's agent needs the person; the menu, which a click opens on
    // macOS and Linux, says who, first, and goes to that friend.
    #[test]
    fn a_friend_who_needs_the_person_comes_first_and_opens_them() {
        let waiting = Snapshot {
            friends: true,
            attention: Some(Attention {
                state: "waiting".into(),
                name: "Daisy".into(),
                pet: "p1".into(),
            }),
            ..Default::default()
        };
        assert_eq!(ids(&waiting, None)[..3], ["attention", "-", "open"]);
        assert_eq!(item_id(&Line::Attention, &waiting), "attention:p1");
        let lang = i18n::Lang::default();
        assert_eq!(
            attention_text(lang, waiting.attention.as_ref().unwrap()),
            format!("Daisy · {}", i18n::t_in(lang, "tray.state_waiting"))
        );
        assert_eq!(
            ids(&Snapshot::default(), None)[0],
            "open",
            "nothing is said when nobody needs the person"
        );
    }

    // The words are found at run time, so the key test cannot see them; an item the menu bar
    // also has takes the menu bar's words, so the two never drift apart.
    #[test]
    fn every_item_has_words_in_every_language_shared_with_the_menu_bar() {
        let desk = Snapshot {
            friends: true,
            desktop: true,
            ..Default::default()
        };
        for lang in i18n::Lang::all() {
            let found = crate::update::Waiting::InStore;
            for line in lines(&desk, Some(&found)) {
                if let Line::Item(id, _) = line {
                    let key = key(id);
                    assert_ne!(i18n::t_in(lang, &key), key, "{key}");
                    assert!(
                        !SHARED.contains(&id) || key.starts_with("menu."),
                        "{id} borrows the menu bar's words"
                    );
                }
            }
            for state in ["waiting", "error"] {
                let key = format!("tray.state_{state}");
                assert_ne!(i18n::t_in(lang, &key), key);
            }
        }
    }

    // A Store update names no version (update.rs), so the tray says one waits without a number.
    #[test]
    fn the_update_item_names_a_version_only_when_one_is_known() {
        for lang in i18n::Lang::all() {
            let named = update_text(lang, Some(&crate::update::Waiting::Version("1.2.3".into())));
            assert!(named.contains("v1.2.3"), "{named}");
            let store = update_text(lang, Some(&crate::update::Waiting::InStore));
            assert!(!store.contains('{') && !store.contains("tray."), "{store}");
            assert_ne!(
                store,
                update_text(lang, None),
                "it says an update waits, not only to check"
            );
        }
    }

    #[test]
    fn the_mark_sits_in_the_bottom_right_corner_with_a_white_ring() {
        let (w, h) = (32u32, 32u32);
        let clear = vec![0u8; (w * h * 4) as usize];
        let marked = with_mark(&clear, w, h, [1, 2, 3]);
        let at = |x: u32, y: u32| &marked[((y * w + x) * 4) as usize..((y * w + x) * 4 + 4) as usize];
        // The centre of the dot is 0.27 of the size in from the corner.
        assert_eq!(at(23, 23), &[1, 2, 3, 255]);
        assert_eq!(at(0, 0), &[0, 0, 0, 0], "the rest of the icon is untouched");
        assert_eq!(at(16, 16), &[0, 0, 0, 0]);
        // Just outside the dot, inside the ring: white.
        assert_eq!(at(23, 30), &[255, 255, 255, 255]);
    }
}
