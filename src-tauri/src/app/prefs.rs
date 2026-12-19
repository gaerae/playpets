// The person's switches: saved as top-level keys of state.json and shown to every page under the
// same names. A new switch is a field here, a line in `restore` and one in `json`, and the command
// that changes it (commands.rs).
use super::*;

/// The yard's sounds: on or off, and how loud (0 to 100). On by default, and quiet.
#[derive(serde::Serialize, serde::Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct Sound {
    pub on: bool,
    pub volume: u8,
}
impl Default for Sound {
    fn default() -> Self {
        Sound { on: true, volume: 40 }
    }
}
impl Sound {
    fn restore(raw: Option<&Value>) -> Sound {
        raw.and_then(|v| serde_json::from_value::<Sound>(v.clone()).ok())
            .map(|s| Sound {
                volume: s.volume.min(100),
                ..s
            })
            .unwrap_or_default()
    }
}

/// What the person picked for the yard: the place (a built-in id or an imported background's),
/// the season, the time of day and the weather. The page checks each against what it has.
const SCENE_KEYS: [&str; 4] = ["world", "season", "period", "weather"];

/// A scene choice as saved, or None for a key or value the page never sends.
pub fn scene_choice(key: &str, value: &str) -> Option<Value> {
    let fits = (1..=64).contains(&value.len())
        && value
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-');
    (SCENE_KEYS.contains(&key) && fits).then(|| json!(value))
}

/// The answer to the winter lights' question ("show the winter yard until January 7?"). The page decides
/// when to ask, since it knows the local date; this only keeps what was said.
/// - `year`: the year of the lights it was answered in, so the question comes once a year.
/// - `previous`: the season to bring back when winter ends, set only when winter was shown on
///   request (None when the person kept their season, or once it has been brought back).
#[derive(serde::Serialize, serde::Deserialize, Clone, Debug, PartialEq)]
pub struct WinterAsked {
    pub year: u32,
    pub previous: Option<String>,
}

impl WinterAsked {
    fn restore(raw: Option<&Value>) -> Option<WinterAsked> {
        let raw = raw?.as_object()?;
        let year = u32::try_from(raw.get("year")?.as_u64()?).ok()?;
        let previous = raw
            .get("previous")
            .and_then(Value::as_str)
            .filter(|season| scene_choice("season", season).is_some())
            .map(String::from);
        year_fits(year).then_some(WinterAsked { year, previous })
    }
}

fn year_fits(year: u32) -> bool {
    (2000..=9999).contains(&year)
}

#[derive(Clone, Debug, PartialEq)]
pub struct Prefs {
    /// Friends out on the desktop roam it. Which ones are out is each friend's own (Pet::on_desktop).
    pub wander: bool,
    /// Grass along the floor of the screen friends first come out on, where they walk (desktop/grass.rs).
    /// On by default.
    pub grass: bool,
    /// How far along that floor the grass reaches, as the person dragged its ends.
    pub grass_span: crate::desktop::grass::Span,
    /// The language the app speaks to the person in; the pet is asked to answer in it too.
    pub language: i18n::Lang,
    /// The person's own language while `PLAYPETS_LANG` forces another for one run: it is what
    /// state.json keeps, so the next run without the variable is in their language again.
    pub kept_language: Option<i18n::Lang>,
    /// The friends talk among themselves every so often (the page keeps the timer).
    pub auto_chatter: bool,
    /// Idle friends now and then dig on their own (the page keeps the timer).
    pub auto_play: bool,
    /// The yard's sounds (the page plays them; src/yard/sound.js).
    pub sound: Sound,
    /// The normal window bounds, restored across launches.
    pub window_rect: Option<window::Rect>,
    pub always_on_top: bool,
    /// The place and the weather picked for the yard (`scene_choice`).
    pub scene: Map<String, Value>,
    /// The winter lights' question and what the person answered (`WinterAsked`).
    pub winter_asked: Option<WinterAsked>,
}

impl Prefs {
    /// The keys of state.json these are saved under.
    pub const KEYS: [&str; 12] = [
        "desktopWander",
        "desktopGrass",
        "desktopGrassSpan",
        "language",
        "autoChatter",
        "autoPlay",
        "sound",
        "windowRect",
        "alwaysOnTop",
        "miniRect",
        "scene",
        "winterAsked",
    ];

    /// Read back from a saved state; a key missing or of the wrong kind takes its default.
    /// The language is picked before (it decides the strings the rest of the start uses).
    pub fn restore(raw: &Value, language: i18n::Lang) -> Prefs {
        let flag = |key: &str| raw.get(key).and_then(|v| v.as_bool()).unwrap_or(false);
        Prefs {
            wander: flag("desktopWander"),
            grass: raw.get("desktopGrass").and_then(Value::as_bool).unwrap_or(true),
            grass_span: crate::desktop::grass::Span::restore(raw.get("desktopGrassSpan")),
            language,
            kept_language: None,
            auto_chatter: flag("autoChatter"),
            auto_play: flag("autoPlay"),
            sound: Sound::restore(raw.get("sound")),
            window_rect: raw
                .get("windowRect")
                // A save from when the app had a separate mini window keeps that window's bounds.
                .or_else(|| raw.get("miniRect"))
                .and_then(window::rect_of),
            always_on_top: flag("alwaysOnTop"),
            scene: raw
                .get("scene")
                .and_then(Value::as_object)
                .map(|saved| {
                    saved
                        .iter()
                        .filter_map(|(key, value)| Some((key.clone(), scene_choice(key, value.as_str()?)?)))
                        .collect()
                })
                .unwrap_or_default(),
            winter_asked: WinterAsked::restore(raw.get("winterAsked")),
        }
    }

    /// As saved; the pages get the switches without the window bounds.
    pub fn json(&self) -> Map<String, Value> {
        let mut m = Map::new();
        m.insert("desktopWander".into(), json!(self.wander));
        m.insert("desktopGrass".into(), json!(self.grass));
        m.insert("desktopGrassSpan".into(), self.grass_span.json());
        m.insert("language".into(), json!(self.language.code()));
        m.insert("autoChatter".into(), json!(self.auto_chatter));
        m.insert("autoPlay".into(), json!(self.auto_play));
        m.insert("sound".into(), json!(self.sound));
        if let Some((x, y, width, height)) = self.window_rect {
            m.insert(
                "windowRect".into(),
                json!({"x": x, "y": y, "width": width, "height": height}),
            );
        }
        m.insert("alwaysOnTop".into(), json!(self.always_on_top));
        m.insert("scene".into(), Value::Object(self.scene.clone()));
        m.insert("winterAsked".into(), json!(self.winter_asked));
        m
    }

    /// The person answered the winter lights' question. With `previous` they want winter shown: it is
    /// chosen now and that season kept to come back to; without, their season stays.
    pub fn answer_winter(&mut self, year: u32, previous: Option<&str>) -> Result<(), String> {
        let bad = || i18n::t("error.bad_request");
        if !year_fits(year) {
            return Err(bad());
        }
        let previous = match previous {
            Some(season) => {
                scene_choice("season", season).ok_or_else(bad)?;
                Some(season.to_string())
            }
            None => None,
        };
        if previous.is_some() {
            self.scene.insert("season".into(), json!("winter"));
        }
        self.winter_asked = Some(WinterAsked { year, previous });
        Ok(())
    }

    /// Winter shown on request ends: the season before comes back, but only if winter is still
    /// what is chosen (a season picked by hand since stays). It comes back once. Returns the season now.
    pub fn end_winter(&mut self) -> Value {
        if let Some(asked) = self.winter_asked.as_mut()
            && let Some(previous) = asked.previous.take()
            && self.scene.get("season") == Some(&json!("winter"))
        {
            self.scene.insert("season".into(), json!(previous));
        }
        self.scene.get("season").cloned().unwrap_or(Value::Null)
    }

    /// The language a run speaks (`forced`, `PLAYPETS_LANG`, before the saved one) and, when that
    /// is not the person's own, the own one kept for state.json, so the next run without the
    /// variable is in their language again.
    pub fn languages(
        saved: Option<&str>,
        forced: Option<&str>,
        system: Option<&str>,
    ) -> (i18n::Lang, Option<i18n::Lang>) {
        let language = i18n::pick_language(saved, forced, system);
        let own = i18n::pick_language(saved, None, system);
        (language, (own != language).then_some(own))
    }

    /// A language the person picked: theirs to keep, even in a run that forced another.
    pub fn choose_language(&mut self, lang: i18n::Lang) {
        self.language = lang;
        self.kept_language = None;
    }

    /// As written to state.json: the switches, with the person's own language when a run forces another.
    pub fn saved(&self) -> Map<String, Value> {
        let mut m = self.json();
        if let Some(kept) = self.kept_language {
            m.insert("language".into(), json!(kept.code()));
        }
        m
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_forced_language_is_spoken_but_the_persons_own_is_saved() {
        let (en, ko) = (i18n::Lang::parse("en").unwrap(), i18n::Lang::parse("ko").unwrap());
        let mut prefs = Prefs::restore(&json!({"language": "en"}), ko);
        prefs.kept_language = Some(en);
        assert_eq!(prefs.json()["language"], json!("ko"));
        assert_eq!(prefs.saved()["language"], json!("en"));
        prefs.kept_language = None;
        assert_eq!(prefs.saved()["language"], json!("ko"));
    }

    #[test]
    fn a_run_forced_into_another_language_keeps_the_persons_until_they_pick_one() {
        let (en, ja, ko) = (
            i18n::Lang::parse("en").unwrap(),
            i18n::Lang::parse("ja").unwrap(),
            i18n::Lang::parse("ko").unwrap(),
        );
        assert_eq!(Prefs::languages(Some("ko"), None, Some("en-US")), (ko, None));
        assert_eq!(Prefs::languages(Some("ko"), Some("en"), None), (en, Some(ko)));
        assert_eq!(
            Prefs::languages(None, Some("ja"), Some("ko-KR")),
            (ja, Some(ko)),
            "the system's"
        );
        assert_eq!(
            Prefs::languages(Some("en"), Some("en"), None),
            (en, None),
            "the same: nothing kept"
        );
        assert_eq!(
            Prefs::languages(Some("ko"), Some("xx"), None),
            (ko, None),
            "an unknown one is not forced"
        );
        let mut prefs = Prefs::restore(&json!({}), en);
        prefs.kept_language = Some(ko);
        prefs.choose_language(ja);
        assert_eq!(
            prefs.saved()["language"],
            json!("ja"),
            "picked in a forced run, it is kept"
        );
    }

    #[test]
    fn the_yard_sounds_start_on_and_quiet_and_a_saved_volume_is_held_to_100() {
        assert_eq!(Sound::restore(None), Sound { on: true, volume: 40 });
        assert_eq!(
            Sound::restore(Some(&json!({"on": false, "volume": 250}))),
            Sound { on: false, volume: 100 }
        );
        assert_eq!(Sound::restore(Some(&json!("loud"))), Sound::default());
    }

    #[test]
    fn window_preferences_migrate_old_bounds_and_save_the_single_window() {
        let lang = i18n::Lang::parse("en").unwrap();
        let old = json!({"miniRect": {"x": 12, "y": 24, "width": 460, "height": 320}});
        let prefs = Prefs::restore(&old, lang);
        let saved = prefs.json();
        assert_eq!(window::rect_of(&saved["windowRect"]), window::rect_of(&old["miniRect"]));
        assert_eq!(saved.get("alwaysOnTop"), Some(&json!(false)));
        assert!(!saved.contains_key("miniRect"));
        let both = json!({"windowRect": {"x": 50, "y": 60, "width": 800, "height": 600}, "miniRect": old["miniRect"], "alwaysOnTop": true});
        let saved = Prefs::restore(&both, lang).json();
        assert_eq!(
            window::rect_of(&saved["windowRect"]),
            window::rect_of(&both["windowRect"])
        );
        assert_eq!(saved.get("alwaysOnTop"), Some(&json!(true)));
    }

    #[test]
    fn switches_come_back_as_they_were_saved_and_bad_ones_take_their_default() {
        let lang = i18n::Lang::parse("en").unwrap();
        let prefs = Prefs {
            wander: true,
            grass: false,
            grass_span: crate::desktop::grass::Span(0.25, 0.75),
            language: lang,
            kept_language: None,
            auto_chatter: true,
            auto_play: true,
            sound: Sound { on: false, volume: 7 },
            window_rect: Some((1.0, 2.0, 300.0, 210.0)),
            always_on_top: true,
            scene: json!({"world": "custom-0b6f2c1e-8d4a-4f1b-9c3e-2a7d5e6f8a90", "season": "winter"})
                .as_object()
                .cloned()
                .unwrap(),
            winter_asked: Some(WinterAsked {
                year: 2026,
                previous: Some("auto".into()),
            }),
        };
        let saved = Value::Object(prefs.json());
        assert_eq!(Prefs::restore(&saved, lang), prefs);
        let mut keys: Vec<_> = prefs.json().keys().cloned().collect();
        keys.sort();
        let mut expected = Prefs::KEYS
            .into_iter()
            .filter(|key| *key != "miniRect")
            .map(String::from)
            .collect::<Vec<_>>();
        expected.sort();
        assert_eq!(keys, expected, "every switch is saved under a key listed in KEYS");

        let odd = json!({"desktopWander": "yes", "autoChatter": 1, "autoPlay": "on", "miniRect": {"x": 1}});
        let back = Prefs::restore(&odd, lang);
        assert!(!back.wander && !back.auto_chatter && !back.auto_play && back.window_rect.is_none());
        assert!(back.grass, "the grass starts on");
        assert_eq!(back.grass_span, crate::desktop::grass::Span::default());
        assert!(!Prefs::restore(&odd, lang).json().contains_key("miniRect"));
    }

    #[test]
    fn the_place_and_weather_picked_come_back_and_odd_ones_are_left_out() {
        let lang = i18n::Lang::parse("en").unwrap();
        let raw = json!({"scene": {
            "world": "woodland", "season": "Winter!", "period": 7, "weather": "snow", "colour": "red"
        }});
        let scene = Prefs::restore(&raw, lang).scene;
        assert_eq!(Value::Object(scene), json!({"world": "woodland", "weather": "snow"}));
        assert!(Prefs::restore(&json!({"scene": "woodland"}), lang).scene.is_empty());
        assert_eq!(scene_choice("period", "night"), Some(json!("night")));
        assert_eq!(scene_choice("colour", "red"), None);
        assert_eq!(scene_choice("world", &"a".repeat(65)), None);
        assert_eq!(scene_choice("world", ""), None);
    }

    // The backend keeps no list of places: a place the page has retired comes back as saved, and the
    // page maps it to the one that replaced it (worlds.js REPLACED).
    #[test]
    fn a_place_the_page_has_retired_is_kept_for_the_page_to_map() {
        let lang = i18n::Lang::parse("en").unwrap();
        let scene = Prefs::restore(&json!({"scene": {"world": "studio"}}), lang).scene;
        assert_eq!(scene.get("world"), Some(&json!("studio")));
    }

    fn asked(year: u32, previous: Option<&str>) -> Option<WinterAsked> {
        Some(WinterAsked {
            year,
            previous: previous.map(String::from),
        })
    }

    #[test]
    fn showing_winter_keeps_the_season_before_and_brings_it_back_once() {
        let lang = i18n::Lang::parse("en").unwrap();
        let mut prefs = Prefs::restore(&json!({"scene": {"season": "spring"}}), lang);
        prefs.answer_winter(2026, Some("spring")).unwrap();
        assert_eq!(prefs.scene["season"], json!("winter"));
        assert_eq!(prefs.winter_asked, asked(2026, Some("spring")));
        assert_eq!(prefs.end_winter(), json!("spring"));
        assert_eq!(prefs.winter_asked, asked(2026, None));
        assert_eq!(prefs.end_winter(), json!("spring"), "a second time changes nothing");
        assert_eq!(prefs.winter_asked, asked(2026, None));

        prefs.answer_winter(2026, Some("spring")).unwrap();
        prefs.scene.insert("season".into(), json!("autumn"));
        assert_eq!(prefs.end_winter(), json!("autumn"), "a season picked by hand stays");
        assert_eq!(prefs.winter_asked, asked(2026, None));
    }

    #[test]
    fn keeping_the_season_is_remembered_for_the_year() {
        let lang = i18n::Lang::parse("en").unwrap();
        let mut prefs = Prefs::restore(&json!({"scene": {"season": "spring"}}), lang);
        let before = prefs.scene.clone();
        prefs.answer_winter(2026, None).unwrap();
        assert_eq!(prefs.scene, before);
        assert_eq!(prefs.winter_asked, asked(2026, None));
        prefs.end_winter();
        assert_eq!(prefs.scene, before);
        assert_eq!(prefs.winter_asked, asked(2026, None));
    }

    #[test]
    fn the_december_answer_comes_back_and_odd_ones_are_left_out() {
        let lang = i18n::Lang::parse("en").unwrap();
        let mut prefs = Prefs::restore(&json!({}), lang);
        assert_eq!(prefs.json()["winterAsked"], Value::Null);
        prefs.answer_winter(2026, Some("summer")).unwrap();
        let saved = Value::Object(prefs.json());
        assert_eq!(saved["winterAsked"], json!({"year": 2026, "previous": "summer"}));
        assert_eq!(Prefs::restore(&saved, lang).winter_asked, asked(2026, Some("summer")));
        for odd in [json!({"year": 1999}), json!({"year": "2026"}), json!("yes")] {
            assert_eq!(Prefs::restore(&json!({"winterAsked": odd}), lang).winter_asked, None);
        }
        let odd = json!({"winterAsked": {"year": 2026, "previous": "Winter!"}});
        assert_eq!(Prefs::restore(&odd, lang).winter_asked, asked(2026, None));
        assert!(prefs.answer_winter(2026, Some("Winter!")).is_err());
        assert!(prefs.answer_winter(10000, None).is_err());
    }
}
