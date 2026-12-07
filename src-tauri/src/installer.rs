use crate::config::load_config;
use crate::file_ops::{resolve_package_path, reveal_in_explorer};
use crate::models::{
    ArchiveAction, PackageItem, PackageKind, PackageOverride, QueueItem, QueueItemStatus,
    QueueState,
};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

pub struct QueueManager {
    state: Mutex<QueueState>,
    cancel_flag: AtomicBool,
    skip_flag: AtomicBool,
    pause_flag: AtomicBool,
}

impl Default for QueueManager {
    fn default() -> Self {
        Self {
            state: Mutex::new(QueueState::default()),
            cancel_flag: AtomicBool::new(false),
            skip_flag: AtomicBool::new(false),
            pause_flag: AtomicBool::new(false),
        }
    }
}

fn now_secs() -> i64 {
    std::time::SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

impl QueueManager {
    pub fn snapshot(&self) -> QueueState {
        self.state.lock().unwrap().clone()
    }

    pub fn pause(&self, app: &AppHandle) {
        self.pause_flag.store(true, Ordering::SeqCst);
        let snap = {
            let mut st = self.state.lock().unwrap();
            st.is_paused = true;
            st.clone()
        };
        let _ = app.emit("queue-update", snap);
    }

    pub fn resume(&self, app: &AppHandle) {
        self.pause_flag.store(false, Ordering::SeqCst);
        let snap = {
            let mut st = self.state.lock().unwrap();
            st.is_paused = false;
            st.clone()
        };
        let _ = app.emit("queue-update", snap);
    }

    pub fn skip_current(&self) {
        self.skip_flag.store(true, Ordering::SeqCst);
    }

    pub fn cancel(&self, app: &AppHandle) {
        self.cancel_flag.store(true, Ordering::SeqCst);
        self.pause_flag.store(false, Ordering::SeqCst);
        let snap = {
            let mut st = self.state.lock().unwrap();
            st.is_paused = false;
            st.clone()
        };
        let _ = app.emit("queue-update", snap);
    }

    pub fn clear(&self, app: &AppHandle) -> Result<(), String> {
        let snap = {
            let mut st = self.state.lock().unwrap();
            if st.is_running {
                return Err("队列正在运行，请先取消后再清空".to_string());
            }
            *st = QueueState::default();
            st.clone()
        };
        let _ = app.emit("queue-update", snap);
        Ok(())
    }

    pub fn start(
        self: &Arc<Self>,
        app: AppHandle,
        repo_root: PathBuf,
        packages: Vec<PackageItem>,
        mode: String,
        use_silent_args: bool,
    ) -> Result<QueueState, String> {
        if packages.is_empty() {
            return Err("未选择任何软件包".to_string());
        }

        let initial_snap = {
            let mut st = self.state.lock().unwrap();
            if st.is_running {
                return Err("当前已有安装队列在运行".to_string());
            }
            self.cancel_flag.store(false, Ordering::SeqCst);
            self.skip_flag.store(false, Ordering::SeqCst);
            self.pause_flag.store(false, Ordering::SeqCst);

            let items = packages
                .iter()
                .map(|p| QueueItem {
                    package_id: p.id.clone(),
                    display_name: p.display_name.clone(),
                    file_name: p.file_name.clone(),
                    kind: p.kind,
                    status: QueueItemStatus::Pending,
                    message: None,
                    started_at: None,
                    finished_at: None,
                })
                .collect();

            *st = QueueState {
                mode: mode.clone(),
                is_running: true,
                is_paused: false,
                current_index: None,
                items,
            };
            st.clone()
        };

        let _ = app.emit("queue-update", initial_snap.clone());

        let mgr = Arc::clone(self);
        std::thread::spawn(move || {
            let cfg = load_config(&repo_root);
            let is_parallel = mode == "parallel";

            for (idx, pkg) in packages.iter().enumerate() {
                if mgr.cancel_flag.load(Ordering::SeqCst) {
                    mgr.mark_remaining_skipped(&app, idx, "已取消");
                    break;
                }

                // Wait while paused
                while mgr.pause_flag.load(Ordering::SeqCst) {
                    if mgr.cancel_flag.load(Ordering::SeqCst) {
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(120));
                }
                if mgr.cancel_flag.load(Ordering::SeqCst) {
                    mgr.mark_remaining_skipped(&app, idx, "已取消");
                    break;
                }

                mgr.skip_flag.store(false, Ordering::SeqCst);
                mgr.update_item(&app, idx, Some(idx), QueueItemStatus::Running, None);

                let override_cfg = cfg
                    .package_overrides
                    .get(&pkg.id)
                    .cloned()
                    .unwrap_or_default();
                let full_path = resolve_package_path(&repo_root, &pkg.id);

                let outcome = execute_item(
                    &full_path,
                    pkg,
                    &override_cfg,
                    &cfg.portable_extract_root,
                    cfg.default_archive_action,
                    use_silent_args,
                    !is_parallel,
                    &mgr.skip_flag,
                    &mgr.cancel_flag,
                );

                match outcome {
                    ExecOutcome::Completed(msg) => {
                        mgr.update_item(&app, idx, Some(idx), QueueItemStatus::Completed, msg);
                        let _ = app.emit("queue-item-finished", pkg.id.clone());
                    }
                    ExecOutcome::Skipped(msg) => {
                        mgr.update_item(&app, idx, Some(idx), QueueItemStatus::Skipped, Some(msg));
                    }
                    ExecOutcome::Failed(err) => {
                        mgr.update_item(&app, idx, Some(idx), QueueItemStatus::Failed, Some(err));
                    }
                }

                if is_parallel {
                    std::thread::sleep(Duration::from_millis(250));
                }
            }

            let final_snap = {
                let mut st = mgr.state.lock().unwrap();
                st.is_running = false;
                st.is_paused = false;
                st.current_index = None;
                st.clone()
            };
            let _ = app.emit("queue-update", final_snap);
            let _ = app.emit("queue-completed", ());
        });

        Ok(initial_snap)
    }

    fn update_item(
        &self,
        app: &AppHandle,
        idx: usize,
        current_index: Option<usize>,
        status: QueueItemStatus,
        message: Option<String>,
    ) {
        let snap = {
            let mut st = self.state.lock().unwrap();
            st.current_index = current_index;
            if let Some(item) = st.items.get_mut(idx) {
                item.status = status;
                item.message = message;
                match status {
                    QueueItemStatus::Running => item.started_at = Some(now_secs()),
                    QueueItemStatus::Completed
                    | QueueItemStatus::Skipped
                    | QueueItemStatus::Failed => item.finished_at = Some(now_secs()),
                    QueueItemStatus::Pending => {}
                }
            }
            st.clone()
        };
        let _ = app.emit("queue-update", snap);
    }

    fn mark_remaining_skipped(&self, app: &AppHandle, from_idx: usize, reason: &str) {
        let snap = {
            let mut st = self.state.lock().unwrap();
            for item in st.items.iter_mut().skip(from_idx) {
                if item.status == QueueItemStatus::Pending {
                    item.status = QueueItemStatus::Skipped;
                    item.message = Some(reason.to_string());
                    item.finished_at = Some(now_secs());
                }
            }
            st.clone()
        };
        let _ = app.emit("queue-update", snap);
    }
}

enum ExecOutcome {
    Completed(Option<String>),
    Skipped(String),
    Failed(String),
}

#[allow(clippy::too_many_arguments)]
fn execute_item(
    full_path: &Path,
    pkg: &PackageItem,
    ov: &PackageOverride,
    portable_root: &str,
    default_archive_action: ArchiveAction,
    use_silent_args: bool,
    wait_for_exit: bool,
    skip_flag: &AtomicBool,
    cancel_flag: &AtomicBool,
) -> ExecOutcome {
    if !full_path.is_file() {
        return ExecOutcome::Failed("文件不存在或已被移动".to_string());
    }

    if pkg.kind == PackageKind::Archive {
        let action = ov.archive_action.unwrap_or(default_archive_action);
        if action == ArchiveAction::Extract {
            let subdir = ov
                .extract_subdir
                .as_deref()
                .filter(|s| !s.trim().is_empty())
                .unwrap_or(&pkg.display_name);
            return match extract_archive_to_portable(full_path, Path::new(portable_root), subdir) {
                Ok(dest) => {
                    let _ = reveal_in_explorer(&dest.to_string_lossy());
                    ExecOutcome::Completed(Some(format!("已解压至 {}", dest.display())))
                }
                Err(e) => ExecOutcome::Failed(e),
            };
        }
    }

    let silent = if use_silent_args {
        ov.silent_args
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
    } else {
        None
    };

    launch_and_optionally_wait(
        full_path,
        &pkg.extension,
        silent,
        ov.run_as_admin,
        wait_for_exit,
        skip_flag,
        cancel_flag,
    )
}

pub fn launch_single_package(
    repo_root: &Path,
    pkg: &PackageItem,
    run_as_admin_override: Option<bool>,
    use_silent_args: bool,
) -> Result<String, String> {
    let cfg = load_config(repo_root);
    let mut ov = cfg
        .package_overrides
        .get(&pkg.id)
        .cloned()
        .unwrap_or_default();
    if let Some(admin) = run_as_admin_override {
        ov.run_as_admin = admin;
    }

    let full_path = resolve_package_path(repo_root, &pkg.id);
    if !full_path.is_file() {
        return Err("文件不存在".to_string());
    }

    let silent = if use_silent_args {
        ov.silent_args
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
    } else {
        None
    };

    let dummy_skip = AtomicBool::new(false);
    let dummy_cancel = AtomicBool::new(false);

    match launch_and_optionally_wait(
        &full_path,
        &pkg.extension,
        silent,
        ov.run_as_admin,
        false,
        &dummy_skip,
        &dummy_cancel,
    ) {
        ExecOutcome::Completed(msg) => Ok(msg.unwrap_or_else(|| "已启动".to_string())),
        ExecOutcome::Skipped(msg) => Ok(msg),
        ExecOutcome::Failed(err) => Err(err),
    }
}

pub fn extract_single_package(
    repo_root: &Path,
    pkg: &PackageItem,
    custom_dest_root: Option<&str>,
) -> Result<String, String> {
    let cfg = load_config(repo_root);
    let ov = cfg
        .package_overrides
        .get(&pkg.id)
        .cloned()
        .unwrap_or_default();
    let full_path = resolve_package_path(repo_root, &pkg.id);
    let root = custom_dest_root
        .filter(|s| !s.trim().is_empty())
        .unwrap_or(&cfg.portable_extract_root);
    let subdir = ov
        .extract_subdir
        .as_deref()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or(&pkg.display_name);

    let dest = extract_archive_to_portable(&full_path, Path::new(root), subdir)?;
    let _ = reveal_in_explorer(&dest.to_string_lossy());
    Ok(dest.to_string_lossy().to_string())
}

#[cfg(windows)]
fn launch_and_optionally_wait(
    full_path: &Path,
    extension: &str,
    silent_args: Option<&str>,
    run_as_admin: bool,
    wait_for_exit: bool,
    skip_flag: &AtomicBool,
    cancel_flag: &AtomicBool,
) -> ExecOutcome {
    use std::os::windows::ffi::OsStrExt;
    use windows::core::PCWSTR;
    use windows::Win32::Foundation::{CloseHandle, WAIT_OBJECT_0};
    use windows::Win32::System::Threading::WaitForSingleObject;
    use windows::Win32::UI::Shell::{ShellExecuteExW, SEE_MASK_NOCLOSEPROCESS, SHELLEXECUTEINFOW};
    use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

    let to_wide = |s: &str| -> Vec<u16> {
        std::ffi::OsStr::new(s)
            .encode_wide()
            .chain(std::iter::once(0))
            .collect()
    };

    let verb = if run_as_admin { "runas" } else { "open" };
    let verb_w = to_wide(verb);

    let (file_w, params_w) = if extension == "msi" && silent_args.is_some() {
        let args = silent_args.unwrap_or_default();
        (
            to_wide("msiexec.exe"),
            Some(to_wide(&format!("/i \"{}\" {args}", full_path.display()))),
        )
    } else {
        (
            to_wide(&full_path.to_string_lossy()),
            silent_args.map(to_wide),
        )
    };

    let dir_w = full_path
        .parent()
        .map(|p| to_wide(&p.to_string_lossy()));

    let mut sei = SHELLEXECUTEINFOW {
        cbSize: std::mem::size_of::<SHELLEXECUTEINFOW>() as u32,
        fMask: SEE_MASK_NOCLOSEPROCESS,
        lpVerb: PCWSTR(verb_w.as_ptr()),
        lpFile: PCWSTR(file_w.as_ptr()),
        lpParameters: params_w
            .as_ref()
            .map(|p| PCWSTR(p.as_ptr()))
            .unwrap_or(PCWSTR::null()),
        lpDirectory: dir_w
            .as_ref()
            .map(|d| PCWSTR(d.as_ptr()))
            .unwrap_or(PCWSTR::null()),
        nShow: SW_SHOWNORMAL.0,
        ..Default::default()
    };

    unsafe {
        if let Err(err) = ShellExecuteExW(&mut sei) {
            return ExecOutcome::Failed(format!("启动失败（可能被用户取消 UAC）: {err}"));
        }

        let hproc = sei.hProcess;
        if hproc.is_invalid() {
            // Some shell associations (like opening a zip or MSIX via AppInstaller) don't return a direct waitable handle
            return ExecOutcome::Completed(Some("已由系统打开".to_string()));
        }

        if !wait_for_exit {
            let _ = CloseHandle(hproc);
            return ExecOutcome::Completed(Some("已拉起".to_string()));
        }

        loop {
            if skip_flag.load(Ordering::SeqCst) {
                let _ = CloseHandle(hproc);
                return ExecOutcome::Skipped("已手动跳过".to_string());
            }
            if cancel_flag.load(Ordering::SeqCst) {
                let _ = CloseHandle(hproc);
                return ExecOutcome::Skipped("已取消等待".to_string());
            }

            let wait = WaitForSingleObject(hproc, 250);
            if wait == WAIT_OBJECT_0 {
                let _ = CloseHandle(hproc);
                return ExecOutcome::Completed(Some("安装进程已结束".to_string()));
            }
        }
    }
}

#[cfg(not(windows))]
fn launch_and_optionally_wait(
    _full_path: &Path,
    _extension: &str,
    _silent_args: Option<&str>,
    _run_as_admin: bool,
    _wait_for_exit: bool,
    _skip_flag: &AtomicBool,
    _cancel_flag: &AtomicBool,
) -> ExecOutcome {
    ExecOutcome::Failed("仅支持 Windows".to_string())
}

fn sanitize_subdir(name: &str) -> String {
    let invalid = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];
    let cleaned: String = name
        .chars()
        .map(|c| if invalid.contains(&c) || c.is_control() { '_' } else { c })
        .collect();
    let trimmed = cleaned.trim().trim_matches('.');
    if trimmed.is_empty() {
        "Extracted".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn extract_archive_to_portable(
    archive_path: &Path,
    portable_root: &Path,
    subdir_name: &str,
) -> Result<PathBuf, String> {
    if !archive_path.is_file() {
        return Err("压缩包不存在".to_string());
    }
    let ext = archive_path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();

    let dest_dir = portable_root.join(sanitize_subdir(subdir_name));
    fs::create_dir_all(&dest_dir).map_err(|e| format!("无法创建解压目录: {e}"))?;

    match ext.as_str() {
        "zip" => {
            extract_zip_native(archive_path, &dest_dir)?;
            Ok(dest_dir)
        }
        "7z" | "rar" => {
            extract_via_tar_or_7z(archive_path, &dest_dir)?;
            Ok(dest_dir)
        }
        _ => Err(format!("不支持解压格式: .{ext}")),
    }
}

fn decode_zip_entry_name(raw: &[u8]) -> String {
    if let Ok(utf8) = std::str::from_utf8(raw) {
        return utf8.to_string();
    }
    let (decoded, _, _) = encoding_rs::GBK.decode(raw);
    decoded.into_owned()
}

fn extract_zip_native(archive_path: &Path, dest_dir: &Path) -> Result<(), String> {
    let file = fs::File::open(archive_path).map_err(|e| format!("打开 ZIP 失败: {e}"))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|e| format!("解析 ZIP 失败（可能已加密或损坏）: {e}"))?;

    // Detect if all entries share a single top-level directory so we don't double-nest folders
    let mut common_top: Option<String> = None;
    let mut single_root = true;
    for i in 0..archive.len() {
        if let Ok(entry) = archive.by_index_raw(i) {
            let name = decode_zip_entry_name(entry.name_raw());
            let norm = name.replace('\\', "/");
            let trimmed = norm.trim_start_matches('/');
            if trimmed.is_empty() {
                continue;
            }
            let first = trimmed.split('/').next().unwrap_or("");
            if !trimmed.contains('/') {
                single_root = false;
                break;
            }
            match &common_top {
                None => common_top = Some(first.to_string()),
                Some(prev) if prev != first => {
                    single_root = false;
                    break;
                }
                _ => {}
            }
        }
    }
    let strip_prefix = if single_root { common_top } else { None };

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("读取压缩项失败: {e}"))?;
        let raw_name = decode_zip_entry_name(entry.name_raw());
        let normalized = raw_name.replace('\\', "/");
        let rel = if let Some(ref prefix) = strip_prefix {
            normalized
                .trim_start_matches('/')
                .strip_prefix(&format!("{prefix}/"))
                .unwrap_or("")
        } else {
            normalized.trim_start_matches('/')
        };

        if rel.is_empty() {
            continue;
        }

        // Prevent Zip Slip
        let mut out_path = dest_dir.to_path_buf();
        for comp in rel.split('/') {
            if comp.is_empty() || comp == "." || comp == ".." {
                continue;
            }
            out_path.push(comp);
        }

        if entry.is_dir() || normalized.ends_with('/') {
            fs::create_dir_all(&out_path).map_err(|e| format!("创建目录失败: {e}"))?;
        } else {
            if let Some(parent) = out_path.parent() {
                fs::create_dir_all(parent).map_err(|e| format!("创建父目录失败: {e}"))?;
            }
            let mut outfile =
                fs::File::create(&out_path).map_err(|e| format!("写入文件失败: {e}"))?;
            io::copy(&mut entry, &mut outfile).map_err(|e| format!("解压数据失败: {e}"))?;
        }
    }

    Ok(())
}

fn extract_via_tar_or_7z(archive_path: &Path, dest_dir: &Path) -> Result<(), String> {
    // 1. Try installed 7-Zip first (fast & supports encrypted/modern RAR5/7z)
    let seven_zip_candidates = [
        r"C:\Program Files\7-Zip\7z.exe",
        r"C:\Program Files (x86)\7-Zip\7z.exe",
        "7z.exe",
    ];
    for bin in seven_zip_candidates {
        if let Ok(output) = Command::new(bin)
            .arg("x")
            .arg("-y")
            .arg(format!("-o{}", dest_dir.display()))
            .arg(archive_path)
            .output()
        {
            if output.status.success() {
                return Ok(());
            }
        }
    }

    // 2. Fallback to Windows 11 built-in tar.exe (libarchive natively handles .7z & .rar)
    if let Ok(output) = Command::new("tar.exe")
        .arg("-xf")
        .arg(archive_path)
        .arg("-C")
        .arg(dest_dir)
        .output()
    {
        if output.status.success() {
            return Ok(());
        }
    }

    Err("无法自动解压此格式（可能受密码保护或系统缺少 7-Zip），请改用系统默认程序打开".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn extracts_zip_and_strips_single_root() {
        let tmp = std::env::temp_dir().join("pkgmgr_test_zip");
        let _ = fs::remove_dir_all(&tmp);
        fs::create_dir_all(&tmp).unwrap();

        let zip_path = tmp.join("demo.zip");
        {
            let file = fs::File::create(&zip_path).unwrap();
            let mut zw = zip::ZipWriter::new(file);
            let opts = zip::write::SimpleFileOptions::default();
            zw.start_file("DemoApp-1.0/测试文件.txt", opts).unwrap();
            zw.write_all(b"hello world").unwrap();
            zw.finish().unwrap();
        }

        let out = extract_archive_to_portable(&zip_path, &tmp.join("Portable"), "DemoApp")
            .expect("extract zip should succeed");
        assert!(out.join("测试文件.txt").is_file());
        let _ = fs::remove_dir_all(&tmp);
    }
}
