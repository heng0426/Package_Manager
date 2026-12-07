pub mod config;
pub mod file_ops;
pub mod icon_extractor;
pub mod installed;
pub mod installer;
pub mod models;
pub mod scanner;
pub mod watcher;

use crate::config::{detect_repo_root, load_config, save_config, save_last_repo_path};
use crate::icon_extractor::get_or_extract_icon_png;
use crate::installer::QueueManager;
use crate::models::{
    AppConfig, DeployProfile, PackageItem, PackageOverride, QueueState, RepoSnapshot,
};
use crate::scanner::scan_repository;
use crate::watcher::RepoWatcher;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, RwLock};
use tauri::{http, AppHandle, Manager, State};

pub struct AppState {
    pub repo_root: RwLock<Option<PathBuf>>,
    pub icon_paths: RwLock<HashMap<String, PathBuf>>,
    pub packages_cache: RwLock<HashMap<String, PackageItem>>,
    pub watcher: Mutex<Option<RepoWatcher>>,
    pub queue: Arc<QueueManager>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            repo_root: RwLock::new(None),
            icon_paths: RwLock::new(HashMap::new()),
            packages_cache: RwLock::new(HashMap::new()),
            watcher: Mutex::new(None),
            queue: Arc::new(QueueManager::default()),
        }
    }
}

impl AppState {
    fn get_repo_root(&self) -> Result<PathBuf, String> {
        self.repo_root
            .read()
            .unwrap()
            .clone()
            .ok_or_else(|| "尚未选择软件仓库目录".to_string())
    }

    fn update_caches(&self, snapshot: &RepoSnapshot) {
        let mut icons = self.icon_paths.write().unwrap();
        let mut pkgs = self.packages_cache.write().unwrap();
        icons.clear();
        pkgs.clear();
        for p in &snapshot.packages {
            icons.insert(p.icon_key.clone(), PathBuf::from(&p.full_path));
            pkgs.insert(p.id.clone(), p.clone());
        }
    }

    fn bind_repo(&self, app: &AppHandle, root: &Path) -> Result<RepoSnapshot, String> {
        let snapshot = scan_repository(root)?;
        {
            *self.repo_root.write().unwrap() = Some(root.to_path_buf());
        }
        self.update_caches(&snapshot);
        save_last_repo_path(root);

        // Restart watcher cleanly for new root
        let mut w_guard = self.watcher.lock().unwrap();
        *w_guard = RepoWatcher::start(root, app.clone()).ok();

        Ok(snapshot)
    }
}

#[tauri::command]
fn init_repo(app: AppHandle, state: State<'_, AppState>) -> Result<Option<RepoSnapshot>, String> {
    if let Some(root) = detect_repo_root() {
        let snap = state.bind_repo(&app, &root)?;
        Ok(Some(snap))
    } else {
        Ok(None)
    }
}

#[tauri::command]
fn set_repo_path(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<RepoSnapshot, String> {
    let root = PathBuf::from(path);
    if !root.is_dir() {
        return Err("所选路径不是有效目录".to_string());
    }
    state.bind_repo(&app, &root)
}

#[tauri::command]
fn rescan_repo(state: State<'_, AppState>) -> Result<RepoSnapshot, String> {
    let root = state.get_repo_root()?;
    let snap = scan_repository(&root)?;
    state.update_caches(&snap);
    Ok(snap)
}

#[tauri::command]
fn save_app_config(state: State<'_, AppState>, config: AppConfig) -> Result<(), String> {
    let root = state.get_repo_root()?;
    save_config(&root, &config)
}

#[tauri::command]
fn save_profiles(
    state: State<'_, AppState>,
    profiles: Vec<DeployProfile>,
) -> Result<AppConfig, String> {
    let root = state.get_repo_root()?;
    let mut cfg = load_config(&root);
    cfg.profiles = profiles;
    save_config(&root, &cfg)?;
    Ok(cfg)
}

#[tauri::command]
fn save_package_override(
    state: State<'_, AppState>,
    package_id: String,
    override_cfg: Option<PackageOverride>,
) -> Result<AppConfig, String> {
    let root = state.get_repo_root()?;
    let mut cfg = load_config(&root);
    match override_cfg {
        Some(ov) => {
            cfg.package_overrides.insert(package_id, ov);
        }
        None => {
            cfg.package_overrides.remove(&package_id);
        }
    }
    save_config(&root, &cfg)?;
    Ok(cfg)
}

#[tauri::command]
fn start_queue(
    app: AppHandle,
    state: State<'_, AppState>,
    package_ids: Vec<String>,
    mode: String,
    use_silent_args: bool,
) -> Result<QueueState, String> {
    let root = state.get_repo_root()?;
    let packages: Vec<PackageItem> = {
        let cache = state.packages_cache.read().unwrap();
        package_ids
            .iter()
            .filter_map(|id| cache.get(id).cloned())
            .collect()
    };
    state
        .queue
        .start(app, root, packages, mode, use_silent_args)
}

#[tauri::command]
fn get_queue_state(state: State<'_, AppState>) -> QueueState {
    state.queue.snapshot()
}

#[tauri::command]
fn pause_queue(app: AppHandle, state: State<'_, AppState>) {
    state.queue.pause(&app);
}

#[tauri::command]
fn resume_queue(app: AppHandle, state: State<'_, AppState>) {
    state.queue.resume(&app);
}

#[tauri::command]
fn skip_queue_item(state: State<'_, AppState>) {
    state.queue.skip_current();
}

#[tauri::command]
fn cancel_queue(app: AppHandle, state: State<'_, AppState>) {
    state.queue.cancel(&app);
}

#[tauri::command]
fn clear_queue(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    state.queue.clear(&app)
}

#[tauri::command]
fn launch_package(
    state: State<'_, AppState>,
    package_id: String,
    run_as_admin: Option<bool>,
    use_silent_args: bool,
) -> Result<String, String> {
    let root = state.get_repo_root()?;
    let pkg = state
        .packages_cache
        .read()
        .unwrap()
        .get(&package_id)
        .cloned()
        .ok_or_else(|| "找不到该安装包".to_string())?;
    installer::launch_single_package(&root, &pkg, run_as_admin, use_silent_args)
}

#[tauri::command]
fn extract_package(
    state: State<'_, AppState>,
    package_id: String,
    custom_dest_root: Option<String>,
) -> Result<String, String> {
    let root = state.get_repo_root()?;
    let pkg = state
        .packages_cache
        .read()
        .unwrap()
        .get(&package_id)
        .cloned()
        .ok_or_else(|| "找不到该压缩包".to_string())?;
    installer::extract_single_package(&root, &pkg, custom_dest_root.as_deref())
}

#[tauri::command]
fn import_files(
    state: State<'_, AppState>,
    source_paths: Vec<String>,
    target_category_id: String,
) -> Result<Vec<String>, String> {
    let root = state.get_repo_root()?;
    file_ops::import_files(&root, &source_paths, &target_category_id)
}

#[tauri::command]
fn move_package(
    state: State<'_, AppState>,
    package_id: String,
    target_category_id: String,
) -> Result<String, String> {
    let root = state.get_repo_root()?;
    file_ops::move_package(&root, &package_id, &target_category_id)
}

#[tauri::command]
fn rename_package(
    state: State<'_, AppState>,
    package_id: String,
    new_name: String,
) -> Result<String, String> {
    let root = state.get_repo_root()?;
    file_ops::rename_package(&root, &package_id, &new_name)
}

#[tauri::command]
fn trash_packages(state: State<'_, AppState>, package_ids: Vec<String>) -> Result<usize, String> {
    let root = state.get_repo_root()?;
    file_ops::trash_packages(&root, &package_ids)
}

#[tauri::command]
fn create_category(state: State<'_, AppState>, folder_name: String) -> Result<String, String> {
    let root = state.get_repo_root()?;
    file_ops::create_category(&root, &folder_name)
}

#[tauri::command]
fn reveal_in_explorer(full_path: String) -> Result<(), String> {
    file_ops::reveal_in_explorer(&full_path)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .register_uri_scheme_protocol("pkgicon", |ctx, req| {
            let path_part = req.uri().path().trim_start_matches('/');
            let icon_key = path_part.strip_suffix(".png").unwrap_or(path_part);

            let state = ctx.app_handle().state::<AppState>();
            let repo_opt = state.repo_root.read().unwrap().clone();
            let file_opt = state.icon_paths.read().unwrap().get(icon_key).cloned();

            if let (Some(repo_root), Some(file_path)) = (repo_opt, file_opt) {
                if let Ok(png) = get_or_extract_icon_png(&repo_root, &file_path, icon_key) {
                    return http::Response::builder()
                        .status(200)
                        .header("Content-Type", "image/png")
                        .header("Cache-Control", "public, max-age=31536000, immutable")
                        .body(png)
                        .unwrap();
                }
            }

            http::Response::builder()
                .status(404)
                .body(Vec::new())
                .unwrap()
        })
        .invoke_handler(tauri::generate_handler![
            init_repo,
            set_repo_path,
            rescan_repo,
            save_app_config,
            save_profiles,
            save_package_override,
            start_queue,
            get_queue_state,
            pause_queue,
            resume_queue,
            skip_queue_item,
            cancel_queue,
            clear_queue,
            launch_package,
            extract_package,
            import_files,
            move_package,
            rename_package,
            trash_packages,
            create_category,
            reveal_in_explorer,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
