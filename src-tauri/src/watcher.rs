use crate::config::META_DIR_NAME;
use notify_debouncer_mini::{new_debouncer, notify::RecursiveMode, DebounceEventResult, Debouncer};
use std::path::Path;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

pub struct RepoWatcher {
    _debouncer: Debouncer<notify::RecommendedWatcher>,
}

impl RepoWatcher {
    pub fn start(repo_root: &Path, app: AppHandle) -> Result<Self, String> {
        let mut debouncer = new_debouncer(
            Duration::from_millis(350),
            move |res: DebounceEventResult| {
                let Ok(events) = res else {
                    return;
                };
                let relevant = events.iter().any(|ev| {
                    let s = ev.path.to_string_lossy();
                    !s.contains(META_DIR_NAME) && !s.contains("00_清单")
                });
                if relevant {
                    let _ = app.emit("repo-changed", ());
                }
            },
        )
        .map_err(|e| format!("创建目录监听失败: {e}"))?;

        debouncer
            .watcher()
            .watch(repo_root, RecursiveMode::Recursive)
            .map_err(|e| format!("监听目录失败: {e}"))?;

        Ok(Self {
            _debouncer: debouncer,
        })
    }
}
