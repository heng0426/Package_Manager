use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PackageKind {
    Installer,
    Archive,
    Registry,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum ArchiveAction {
    #[default]
    Open,
    Extract,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PackageItem {
    pub id: String,
    pub file_name: String,
    pub display_name: String,
    pub version: Option<String>,
    pub arch: Option<String>,
    pub is_portable: bool,
    pub category_id: String,
    pub category_name: String,
    pub extension: String,
    pub kind: PackageKind,
    pub size_bytes: u64,
    pub modified_at: i64,
    pub full_path: String,
    pub canonical_key: String,
    pub icon_key: String,
    pub installed: bool,
    pub installed_version: Option<String>,
    pub installed_display_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CategoryInfo {
    pub id: String,
    pub name: String,
    pub sort_order: i32,
    pub count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateGroup {
    pub key: String,
    pub display_name: String,
    pub item_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeployProfile {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub items: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct PackageOverride {
    #[serde(default)]
    pub silent_args: Option<String>,
    #[serde(default)]
    pub run_as_admin: bool,
    #[serde(default)]
    pub archive_action: Option<ArchiveAction>,
    #[serde(default)]
    pub extract_subdir: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    #[serde(default = "default_portable_root")]
    pub portable_extract_root: String,
    #[serde(default)]
    pub default_archive_action: ArchiveAction,
    #[serde(default = "default_theme")]
    pub theme: String,
    #[serde(default = "default_ui_style")]
    pub ui_style: String,
    #[serde(default)]
    pub profiles: Vec<DeployProfile>,
    #[serde(default)]
    pub package_overrides: HashMap<String, PackageOverride>,
}

fn default_portable_root() -> String {
    "D:\\Portable".to_string()
}

fn default_theme() -> String {
    "system".to_string()
}

fn default_ui_style() -> String {
    "heroui".to_string()
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            portable_extract_root: default_portable_root(),
            default_archive_action: ArchiveAction::Open,
            theme: default_theme(),
            ui_style: default_ui_style(),
            profiles: Vec::new(),
            package_overrides: HashMap::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepoSnapshot {
    pub repo_path: String,
    pub categories: Vec<CategoryInfo>,
    pub packages: Vec<PackageItem>,
    pub duplicates: Vec<DuplicateGroup>,
    pub config: AppConfig,
    pub scanned_at: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum QueueItemStatus {
    Pending,
    Running,
    Completed,
    Skipped,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QueueItem {
    pub package_id: String,
    pub display_name: String,
    pub file_name: String,
    pub kind: PackageKind,
    pub status: QueueItemStatus,
    pub message: Option<String>,
    pub started_at: Option<i64>,
    pub finished_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QueueState {
    pub mode: String,
    pub is_running: bool,
    pub is_paused: bool,
    pub current_index: Option<usize>,
    pub items: Vec<QueueItem>,
}

impl Default for QueueState {
    fn default() -> Self {
        Self {
            mode: "sequential".to_string(),
            is_running: false,
            is_paused: false,
            current_index: None,
            items: Vec::new(),
        }
    }
}
