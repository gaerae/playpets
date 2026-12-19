// The state at start: the pets found on this computer, the saved state read back (what makes no
// sense left out, a newer app's keys carried along), and the language to speak.
use super::*;

/// The pets on this computer: the samples that ship with the app (first, in their order), Codex's
/// own pet folder, and the folders brought in by address or picked by hand.
struct FoundPets {
    assets: Vec<catalog::Asset>,
    codex_root: PathBuf,
    builtin_root: PathBuf,
    warnings: Vec<String>,
}
fn load_assets(app: &tauri::App, store: &store::Store, imports: &[String], picked: &[String]) -> FoundPets {
    let mut warnings = Vec::new();
    // Codex keeps its pets in ~/.codex/pets; they are offered without being imported.
    let codex_root = std::env::var("CODEX_HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|_| app.path().home_dir().map(|h| h.join(".codex")).unwrap_or_default())
        .join("pets");
    // The sample pets come first so a fresh install has something to invite.
    let (builtin_root, unpack_warnings) = builtin::unpack(&store.dir.join("builtin"));
    warnings.extend(unpack_warnings);
    let (mut assets, builtin_warnings) = catalog::scan_pets(&builtin_root, catalog::Place::Builtin);
    assets.retain(|a| builtin::shelf_rank(&a.folder) != usize::MAX);
    assets.sort_by_key(|a| builtin::shelf_rank(&a.folder));
    warnings.extend(builtin_warnings);
    let (codex_assets, scan_warnings) = catalog::scan_pets(&codex_root, catalog::Place::Codex);
    assets.extend(codex_assets);
    warnings.extend(scan_warnings);
    for folder in imports {
        match catalog::read_pet(std::path::Path::new(folder)) {
            Ok(a) => {
                if !assets.iter().any(|x| x.id == a.id) {
                    assets.push(catalog::Asset {
                        place: catalog::place_of(&store.dir.join("pets"), &a.folder, picked),
                        ..a
                    });
                }
            }
            Err(e) => warnings.push(e),
        }
    }
    FoundPets {
        assets,
        codex_root,
        builtin_root,
        warnings,
    }
}

/// The saved AI connections this app can use, and the ones it cannot (a kind it does not know),
/// which are kept as they were.
fn load_providers(raw: &Value) -> (Vec<Value>, Vec<Value>) {
    let mut providers: Vec<Value> = Vec::new();
    let mut parked: Vec<Value> = Vec::new();
    for p in raw
        .get("providers")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .take(providers::LIMIT)
    {
        let Some(id) = p.get("id").and_then(|v| v.as_str()) else {
            continue;
        };
        if providers.iter().chain(&parked).any(|q| providers::id_of(q) == id) {
            continue;
        }
        match http::validate_config(&p) {
            Ok(config) => providers.push(providers::entry(id, &p, &config)),
            Err(_) => parked.push(p),
        }
    }
    (providers, parked)
}

fn parked_pet_counts(parked: &[Value], asset_ids: &[String]) -> (usize, usize) {
    let missing = parked
        .iter()
        .filter(|pet| {
            !asset_ids
                .iter()
                .any(|id| pet.get("assetId").and_then(Value::as_str) == Some(id.as_str()))
        })
        .count();
    (missing, parked.len() - missing)
}

/// Reads the saved state and the pets on this computer. Whatever cannot be used (a pet whose
/// file is gone, a connection that no longer validates) is left out rather than failing the start.
pub fn load_state(app: &tauri::App) -> tauri::Result<AppData> {
    let data_dir = match std::env::var("PLAYPETS_DATA") {
        Ok(dir) if !dir.is_empty() => PathBuf::from(dir),
        _ => app.path().app_data_dir()?,
    };
    let store = store::Store { dir: data_dir };
    let mut warnings = Vec::new();
    let mut raw = store.read("state.json", json!({})).unwrap_or_else(|e| {
        warnings.push(e);
        json!({})
    });
    // A file from a newer app: its known fields are read, the rest travels along (`extra`,
    // parked providers), and a copy is kept before this app writes its own shape over it.
    let schema = raw.get("schema").and_then(|v| v.as_u64()).unwrap_or(0);
    if schema > SCHEMA {
        store.keep_copy("state.json", &format!("newer-{schema}"));
        warnings.push(i18n::tr("store.newer", &[("name", "state.json")]));
    }
    let saved_language = raw.get("language").and_then(|v| v.as_str());
    let system = sys_locale::get_locale();
    let (language, kept_language) = Prefs::languages(saved_language, i18n::forced().as_deref(), system.as_deref());
    i18n::set(language);
    let strings = |raw: &serde_json::Value, key: &str| -> Vec<String> {
        raw.get(key)
            .and_then(|v| v.as_array())
            .map(|a| a.iter().filter_map(|v| v.as_str().map(str::to_string)).collect())
            .unwrap_or_default()
    };

    let imports: Vec<String> = strings(&raw, "imports").into_iter().take(200).collect();
    let picked: Vec<String> = strings(&raw, "picked").into_iter().take(200).collect();
    let agent_pets: HashMap<String, String> = raw
        .get("agentPets")
        .and_then(|v| v.as_object())
        .map(|o| {
            o.iter()
                .filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_string())))
                .collect()
        })
        .unwrap_or_default();
    let found = load_assets(app, &store, &imports, &picked);
    let (assets, root, builtin_root) = (found.assets, found.codex_root, found.builtin_root);
    warnings.extend(found.warnings);

    let asset_ids: Vec<String> = assets.iter().map(|a| a.id.clone()).collect();
    builtin::migrate_saved_friends(&mut raw, &assets);
    let mut pets = model::restore_pets(&raw, &asset_ids);
    let parked_pets = model::parked_pets(&raw, &pets);
    let (missing, full) = parked_pet_counts(&parked_pets, &asset_ids);
    if missing > 0 {
        warnings.push(i18n::tr("pets.parked_missing", &[("count", &missing.to_string())]));
    }
    if full > 0 {
        warnings.push(i18n::tr(
            "pets.parked_full",
            &[("count", &full.to_string()), ("limit", &model::LIMIT.to_string())],
        ));
    }
    let (providers, parked) = load_providers(&raw);
    for p in pets.iter_mut() {
        if !providers.iter().any(|c| providers::id_of(c) == p.provider_id) {
            p.provider_id.clear();
        }
    }

    // A friend that is no longer there takes its bond with it; a parked one keeps it.
    let ids: Vec<String> = pets
        .iter()
        .map(|p| p.id.clone())
        .chain(parked_pets.iter().filter_map(|p| p["id"].as_str().map(str::to_string)))
        .collect();
    let mut bonds = bond::Bonds::restore(raw.get("bonds"), &ids);
    let now = now_ms();
    let mut garden = garden::Garden::restore(raw.get("garden"), now);
    crate::pets::forget_days_after(&mut bonds, &mut garden, &crate::pets::latest_day(now));
    let folders = Folders::look(&store.dir, &builtin_root, &root);
    Ok(AppData {
        store,
        codex_pets: root,
        builtin_pets: builtin_root,
        assets,
        warnings,
        pets,
        prefs: Prefs {
            kept_language,
            ..Prefs::restore(&raw, language)
        },
        imports,
        picked,
        agent_pets,
        autostart: false,
        garden,
        album: album::Album::restore(raw.get("album")),
        bonds,
        letters: letters::Letters::restore(raw.get("letters")),
        notes: crate::pets::notes::Notes::restore(raw.get("notes")),
        providers,
        parked_providers: parked,
        parked_pets,
        extra: extras(&raw),
        secret_ids: strings(&raw, "secretIds").into_iter().collect(),
        statuses: HashMap::new(),
        talks: chat::Talks::default(),
        importing: Vec::new(),
        provider_updates: HashSet::new(),
        letters_writing: HashSet::new(),
        letters_key_missed: false,
        detected: nothing_detected(),
        activity: HashMap::new(),
        helpers: HashMap::new(),
        hidden_decor: None,
        night_decor: Vec::new(),
        folders,
    })
}

/// What is known about the AIs on this computer before the first look (`providers::detect`): none
/// found, and nothing said about signing in, which the page reads as unknown.
fn nothing_detected() -> Value {
    json!({"claude": false, "codex": false, "ollama": []})
}

/// Whether the webview's storage belongs to this data folder, so what a version before 1.4.0 kept
/// there may move in: the system's own folder, or a test run's private webview. Another folder
/// (`PLAYPETS_DATA`) shares the webview with the installed app and leaves its copies alone.
pub fn owns_webview_storage(custom: Option<&str>, e2e: bool) -> bool {
    e2e || custom.is_none_or(str::is_empty)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nothing_is_known_about_the_clis_before_the_first_look() {
        let d = nothing_detected();
        assert_eq!(d["claude"], json!(false));
        // Signed out would lock a friend's chat for the second the look takes: unknown locks nothing.
        assert!(d.get("signedIn").is_none());
    }

    #[test]
    fn only_the_systems_own_data_folder_takes_what_the_webview_kept() {
        assert!(owns_webview_storage(None, false));
        assert!(owns_webview_storage(Some(""), false));
        assert!(
            !owns_webview_storage(Some("/tmp/dev-data"), false),
            "a second folder shares the webview"
        );
        assert!(
            owns_webview_storage(Some("/tmp/e2e"), true),
            "a test run's webview is its own"
        );
    }

    #[test]
    fn parked_friends_with_missing_assets_are_not_counted_as_yard_overflow() {
        let parked = vec![
            json!({"id": "lost-one", "assetId": "missing-one"}),
            json!({"id": "waiting", "assetId": "available"}),
            json!({"id": "lost-two", "assetId": "missing-two"}),
        ];
        assert_eq!(parked_pet_counts(&parked, &["available".into()]), (2, 1));
    }

    #[test]
    fn parked_friend_counts_allow_each_reason_to_be_absent() {
        let parked = vec![json!({"id": "friend", "assetId": "available"})];
        assert_eq!(parked_pet_counts(&[], &[]), (0, 0));
        assert_eq!(parked_pet_counts(&parked, &[]), (1, 0));
        assert_eq!(parked_pet_counts(&parked, &["available".into()]), (0, 1));
    }
}
