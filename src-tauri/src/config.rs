use crate::models::AppConfig;
use std::fs;
use std::path::{Path, PathBuf};

pub const META_DIR_NAME: &str = ".pkgmanager";
pub const CONFIG_FILE_NAME: &str = "config.json";
pub const ICONS_DIR_NAME: &str = "icons";
const DEFAULT_REPO_PATH: &str = r"E:\软件仓库";

pub fn meta_dir(repo_root: &Path) -> PathBuf {
    repo_root.join(META_DIR_NAME)
}

pub fn icons_dir(repo_root: &Path) -> PathBuf {
    meta_dir(repo_root).join(ICONS_DIR_NAME)
}

pub fn config_path(repo_root: &Path) -> PathBuf {
    meta_dir(repo_root).join(CONFIG_FILE_NAME)
}

pub fn ensure_meta_dirs(repo_root: &Path) -> Result<(), String> {
    let mdir = meta_dir(repo_root);
    let idir = icons_dir(repo_root);
    let newly_created = !mdir.exists();
    fs::create_dir_all(&idir).map_err(|e| format!("无法创建配置目录: {e}"))?;
    if newly_created {
        hide_directory_on_windows(&mdir);
    }
    Ok(())
}

#[cfg(windows)]
fn hide_directory_on_windows(path: &Path) {
    use std::os::windows::ffi::OsStrExt;
    use windows::core::PCWSTR;
    use windows::Win32::Storage::FileSystem::{SetFileAttributesW, FILE_ATTRIBUTE_HIDDEN};

    let wide: Vec<u16> = path
        .as_os_str()
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    unsafe {
        let _ = SetFileAttributesW(PCWSTR(wide.as_ptr()), FILE_ATTRIBUTE_HIDDEN);
    }
}

#[cfg(not(windows))]
fn hide_directory_on_windows(_path: &Path) {}

#[cfg(windows)]
fn documents_dir() -> Option<PathBuf> {
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use windows::Win32::System::Com::CoTaskMemFree;
    use windows::Win32::UI::Shell::{FOLDERID_Documents, SHGetKnownFolderPath, KF_FLAG_DEFAULT};

    unsafe {
        let ptr = SHGetKnownFolderPath(&FOLDERID_Documents, KF_FLAG_DEFAULT, None).ok()?;
        let wide = ptr.as_wide();
        let path = PathBuf::from(OsString::from_wide(wide));
        CoTaskMemFree(Some(ptr.0 as *const _));
        Some(path)
    }
}

#[cfg(not(windows))]
fn documents_dir() -> Option<PathBuf> {
    std::env::var_os("HOME").map(|dir| PathBuf::from(dir).join("Documents"))
}

fn pointer_file_path() -> Option<PathBuf> {
    documents_dir().map(|dir| {
        dir.join("HengSwDoc")
            .join("PackageManager")
            .join("last_repo.txt")
    })
}

fn app_prefs_path() -> Option<PathBuf> {
    documents_dir().map(|dir| {
        dir.join("HengSwDoc")
            .join("PackageManager")
            .join("app_prefs.json")
    })
}

pub fn load_app_prefs() -> crate::app_update::AppPrefs {
    let Some(path) = app_prefs_path() else {
        return crate::app_update::AppPrefs::default();
    };
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(prefs) = serde_json::from_str::<crate::app_update::AppPrefs>(&raw) {
            return prefs;
        }
    }
    crate::app_update::AppPrefs::default()
}

pub fn save_app_prefs(prefs: &crate::app_update::AppPrefs) -> Result<(), String> {
    if cfg!(test) {
        return Ok(());
    }
    let path = app_prefs_path().ok_or_else(|| "无法解析应用配置目录".to_string())?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建配置目录失败: {e}"))?;
    }
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(prefs).map_err(|e| format!("序列化偏好失败: {e}"))?;
    fs::write(&tmp, json).map_err(|e| format!("写入临时偏好失败: {e}"))?;
    fs::rename(&tmp, &path).map_err(|e| format!("保存偏好失败: {e}"))?;
    Ok(())
}

pub fn save_last_repo_path(repo_root: &Path) {
    if let Some(p) = pointer_file_path() {
        if let Some(parent) = p.parent() {
            let _ = fs::create_dir_all(parent);
        }
        let _ = fs::write(p, repo_root.to_string_lossy().as_bytes());
    }
}

fn read_last_repo_path() -> Option<PathBuf> {
    let p = pointer_file_path()?;
    let raw = fs::read_to_string(p).ok()?;
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    let path = PathBuf::from(trimmed);
    if path.is_dir() {
        Some(path)
    } else {
        None
    }
}

fn looks_like_repo_dir(dir: &Path) -> bool {
    if !dir.is_dir() {
        return false;
    }
    if config_path(dir).is_file() {
        return true;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return false;
    };
    let mut numbered_dirs = 0usize;
    for entry in entries.flatten() {
        if entry.path().is_dir() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.len() >= 3
                && name.as_bytes()[0].is_ascii_digit()
                && name.as_bytes()[1].is_ascii_digit()
                && name.as_bytes()[2] == b'_'
            {
                numbered_dirs += 1;
            }
        }
    }
    numbered_dirs >= 2
}

/// Auto-detect repository root:
/// 1. Executable directory if it already looks like a software repo (portable deployment).
/// 2. Saved last-opened repo path in Documents\HengSwDoc\PackageManager\last_repo.txt.
/// 3. Default E:\软件仓库 if present.
pub fn detect_repo_root() -> Option<PathBuf> {
    if let Ok(exe) = std::env::current_exe() {
        if let Some(exe_dir) = exe.parent() {
            if looks_like_repo_dir(exe_dir) {
                return Some(exe_dir.to_path_buf());
            }
        }
    }

    if let Some(saved) = read_last_repo_path() {
        return Some(saved);
    }

    let default_path = PathBuf::from(DEFAULT_REPO_PATH);
    if default_path.is_dir() {
        return Some(default_path);
    }

    None
}

pub fn load_config(repo_root: &Path) -> AppConfig {
    let path = config_path(repo_root);
    if let Ok(text) = fs::read_to_string(&path) {
        if let Ok(cfg) = serde_json::from_str::<AppConfig>(&text) {
            return cfg;
        }
    }
    AppConfig::default()
}

pub fn save_config(repo_root: &Path, config: &AppConfig) -> Result<(), String> {
    ensure_meta_dirs(repo_root)?;
    let path = config_path(repo_root);
    let tmp = meta_dir(repo_root).join("config.json.tmp");
    let json =
        serde_json::to_string_pretty(config).map_err(|e| format!("序列化配置失败: {e}"))?;
    fs::write(&tmp, json).map_err(|e| format!("写入临时配置失败: {e}"))?;
    fs::rename(&tmp, &path).map_err(|e| format!("保存配置失败: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_pointer_file_path_under_documents_hengswdoc() {
        let docs = documents_dir().expect("documents_dir should resolve");
        assert!(docs.is_dir(), "resolved documents dir should exist: {docs:?}");
        let pointer = pointer_file_path().expect("pointer_file_path should resolve");
        assert_eq!(
            pointer,
            docs.join("HengSwDoc")
                .join("PackageManager")
                .join("last_repo.txt")
        );
        println!("pointer_file_path = {}", pointer.display());
    }
}
