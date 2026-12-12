use crate::config::{load_config, META_DIR_NAME};
use crate::installed::{canonicalize_app_name, is_generic_name, InstalledIndex};
use crate::models::{CategoryInfo, DuplicateGroup, PackageItem, PackageKind, RepoSnapshot};
use once_cell::sync::Lazy;
use regex::Regex;
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, HashMap};
use std::fs;
use std::path::Path;
use std::time::UNIX_EPOCH;

const IGNORED_DIRS: &[&str] = &["00_清单", META_DIR_NAME];

static RE_CATEGORY_PREFIX: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^(\d+)[_\-\s\.]+(.+)$").unwrap());
static RE_VERSION: Lazy<Regex> = Lazy::new(|| {
    Regex::new(r"(?i)(?:^|[\s_\-\(])v?(\d+(?:\.\d+){1,3}[a-z]?|2\dH[12])(?:$|[\s_\-\)\.])").unwrap()
});
static RE_ARCH_X64: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"(?i)(?:^|[\s_\-\(])(x64|amd64|win64|x86[_\-]?64|64bit)(?:$|[\s_\-\)\.])").unwrap());
static RE_ARCH_X86: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"(?i)(?:^|[\s_\-\(])(x86|ia32|win32|32bit)(?:$|[\s_\-\)\.])").unwrap());
static RE_ARCH_ARM64: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"(?i)(?:^|[\s_\-\(])(arm64|aarch64)(?:$|[\s_\-\)\.])").unwrap());

pub fn classify_extension(ext: &str) -> Option<PackageKind> {
    match ext {
        "exe" | "msi" | "msix" | "appx" | "msixbundle" => Some(PackageKind::Installer),
        "zip" | "rar" | "7z" => Some(PackageKind::Archive),
        "reg" => Some(PackageKind::Registry),
        _ => None,
    }
}

pub fn parse_category_folder(folder_name: &str) -> (i32, String) {
    if folder_name.is_empty() {
        return (999, "根目录".to_string());
    }
    if let Some(caps) = RE_CATEGORY_PREFIX.captures(folder_name) {
        let order = caps[1].parse::<i32>().unwrap_or(99);
        let name = caps[2].trim().to_string();
        return (order, name);
    }
    (100, folder_name.to_string())
}

pub fn compute_icon_key(rel_id: &str, size: u64, mtime: i64) -> String {
    let mut hasher = Sha256::new();
    hasher.update(rel_id.as_bytes());
    hasher.update(b"|");
    hasher.update(size.to_le_bytes());
    hasher.update(b"|");
    hasher.update(mtime.to_le_bytes());
    let digest = hasher.finalize();
    hex::encode(&digest[..12])
}

pub struct ParsedFilename {
    pub display_name: String,
    pub version: Option<String>,
    pub arch: Option<String>,
    pub is_portable: bool,
    pub canonical_key: String,
}

pub fn parse_filename(file_name: &str, category_id: &str) -> ParsedFilename {
    let stem = Path::new(file_name)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| file_name.to_string());

    let lower = stem.to_lowercase();
    let version = RE_VERSION
        .captures(&stem)
        .map(|c| c[1].to_string())
        .or_else(|| {
            if lower.contains("latest") || stem.contains("最新版") {
                Some("最新版".to_string())
            } else {
                None
            }
        });

    let arch = if RE_ARCH_ARM64.is_match(&stem) {
        Some("arm64".to_string())
    } else if RE_ARCH_X64.is_match(&stem) {
        Some("x64".to_string())
    } else if RE_ARCH_X86.is_match(&stem) {
        Some("x86".to_string())
    } else {
        None
    };

    let is_portable = lower.contains("portable")
        || stem.contains("便携")
        || stem.contains("绿色")
        || stem.contains("单文件")
        || category_id.contains("便携");

    let display_name = clean_display_name(&stem, version.as_deref());
    let canonical_key = canonicalize_app_name(&stem);

    ParsedFilename {
        display_name,
        version,
        arch,
        is_portable,
        canonical_key,
    }
}

fn clean_display_name(stem: &str, version: Option<&str>) -> String {
    let mut s = stem.to_string();

    // Remove version token if present so title stays clean (version is shown in metadata badge)
    if let Some(ver) = version {
        if ver != "最新版" {
            let escaped = regex::escape(ver);
            if let Ok(re) = Regex::new(&format!(r"(?i)[\s_\-\(]*v?{escaped}[\s_\-\)]*")) {
                s = re.replace(&s, " ").to_string();
            }
        }
    }

    // Remove noisy packaging suffixes while keeping meaningful words
    static RE_NOISE: Lazy<Regex> = Lazy::new(|| {
        Regex::new(
            r"(?i)(?:^|[\s_\-\(])(x86[_\-]?64|amd64|x64|x86|win64|win32|ia32|64bit|32bit|windows|setup|installer|portable|online|latest|zh[_\-]?cn|最新版)(?:$|[\s_\-\)])",
        )
        .unwrap()
    });
    // Iteratively strip trailing/embedded packaging noise (twice to catch adjacent tokens like `-windows-x64-setup`)
    for _ in 0..3 {
        let next = RE_NOISE.replace_all(&s, " ").to_string();
        if next == s {
            break;
        }
        s = next;
    }

    // Replace underscores and stray dashes with spaces, collapse whitespace
    s = s
        .replace('_', " ")
        .replace("()", "")
        .replace("( )", "");
    let cleaned = s
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .trim_matches(|c: char| matches!(c, '-' | '.' | '_' | ' '))
        .to_string();

    if cleaned.len() < 2 {
        stem.to_string()
    } else {
        cleaned
    }
}

pub fn scan_repository(repo_root: &Path) -> Result<RepoSnapshot, String> {
    if !repo_root.is_dir() {
        return Err(format!("目录不存在: {}", repo_root.display()));
    }

    let config = load_config(repo_root);
    let installed_index = InstalledIndex::scan();

    let mut packages: Vec<PackageItem> = Vec::new();
    let mut category_map: BTreeMap<String, (i32, String, usize)> = BTreeMap::new();

    let entries = fs::read_dir(repo_root).map_err(|e| format!("读取目录失败: {e}"))?;

    for entry in entries.flatten() {
        let path = entry.path();
        let file_name = entry.file_name().to_string_lossy().to_string();

        if file_name.starts_with('.') || IGNORED_DIRS.contains(&file_name.as_str()) {
            continue;
        }

        if path.is_dir() {
            let (sort_order, cat_name) = parse_category_folder(&file_name);
            let mut count = 0usize;

            if let Ok(sub_entries) = fs::read_dir(&path) {
                for sub in sub_entries.flatten() {
                    let sub_path = sub.path();
                    if !sub_path.is_file() {
                        continue;
                    }
                    if let Some(pkg) = build_package_item(
                        &sub_path,
                        &file_name,
                        &cat_name,
                        &installed_index,
                    ) {
                        packages.push(pkg);
                        count += 1;
                    }
                }
            }

            category_map.insert(file_name, (sort_order, cat_name, count));
        } else if path.is_file() {
            let (sort_order, cat_name) = parse_category_folder("");
            if let Some(pkg) = build_package_item(&path, "", &cat_name, &installed_index) {
                packages.push(pkg);
                let entry = category_map
                    .entry(String::new())
                    .or_insert((sort_order, cat_name, 0));
                entry.2 += 1;
            }
        }
    }

    // Sort packages: by category sort order, then display name
    let cat_order_lookup: HashMap<String, i32> = category_map
        .iter()
        .map(|(id, (ord, _, _))| (id.clone(), *ord))
        .collect();

    packages.sort_by(|a, b| {
        let oa = cat_order_lookup.get(&a.category_id).copied().unwrap_or(999);
        let ob = cat_order_lookup.get(&b.category_id).copied().unwrap_or(999);
        oa.cmp(&ob)
            .then_with(|| a.display_name.to_lowercase().cmp(&b.display_name.to_lowercase()))
            .then_with(|| a.file_name.to_lowercase().cmp(&b.file_name.to_lowercase()))
    });

    let mut categories: Vec<CategoryInfo> = category_map
        .into_iter()
        .map(|(id, (sort_order, name, count))| CategoryInfo {
            id,
            name,
            sort_order,
            count,
        })
        .collect();
    categories.sort_by(|a, b| a.sort_order.cmp(&b.sort_order).then_with(|| a.id.cmp(&b.id)));

    let duplicates = detect_duplicates(&packages);

    let scanned_at = std::time::SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    Ok(RepoSnapshot {
        repo_path: repo_root.to_string_lossy().to_string(),
        categories,
        packages,
        duplicates,
        config,
        scanned_at,
    })
}

fn build_package_item(
    path: &Path,
    category_id: &str,
    category_name: &str,
    installed_index: &InstalledIndex,
) -> Option<PackageItem> {
    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())?;
    let kind = classify_extension(&ext)?;

    let file_name = path.file_name()?.to_string_lossy().to_string();
    if file_name.starts_with('.') {
        return None;
    }

    let meta = fs::metadata(path).ok()?;
    let size_bytes = meta.len();
    let modified_at = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    let id = if category_id.is_empty() {
        file_name.clone()
    } else {
        format!("{category_id}/{file_name}")
    };

    let parsed = parse_filename(&file_name, category_id);
    let icon_key = compute_icon_key(&id, size_bytes, modified_at);

    // Match Windows installed status (skip .reg and preset resource archives)
    let is_preset_pack = file_name.contains("预设") || file_name.contains("补丁") || file_name.contains("规则");
    let installed_match = if kind != PackageKind::Registry && !is_preset_pack {
        installed_index.find_match(&parsed.canonical_key, &parsed.display_name)
    } else {
        None
    };

    Some(PackageItem {
        id,
        file_name,
        display_name: parsed.display_name,
        version: parsed.version,
        arch: parsed.arch,
        is_portable: parsed.is_portable,
        category_id: category_id.to_string(),
        category_name: category_name.to_string(),
        extension: ext,
        kind,
        size_bytes,
        modified_at,
        full_path: path.to_string_lossy().to_string(),
        canonical_key: parsed.canonical_key,
        icon_key,
        installed: installed_match.is_some(),
        installed_version: installed_match.and_then(|m| m.display_version.clone()),
        installed_display_name: installed_match.map(|m| m.display_name.clone()),
    })
}

fn detect_duplicates(packages: &[PackageItem]) -> Vec<DuplicateGroup> {
    let mut groups: HashMap<String, Vec<&PackageItem>> = HashMap::new();

    for pkg in packages {
        // Skip registry files, preset packs, language packs, and generic names
        if pkg.kind == PackageKind::Registry
            || pkg.canonical_key.len() < 2
            || is_generic_name(&pkg.canonical_key)
            || pkg.file_name.contains("预设")
            || pkg.file_name.contains("补丁")
            || pkg.file_name.contains("Lang")
            || pkg.file_name.contains("汉化")
        {
            continue;
        }
        groups
            .entry(pkg.canonical_key.clone())
            .or_default()
            .push(pkg);
    }

    let mut result: Vec<DuplicateGroup> = groups
        .into_iter()
        .filter(|(_, items)| items.len() >= 2)
        .map(|(key, mut items)| {
            // Sort newest modified date first, then installer before archive, then larger size
            items.sort_by(|a, b| {
                b.modified_at
                    .cmp(&a.modified_at)
                    .then_with(|| (a.kind != PackageKind::Installer).cmp(&(b.kind != PackageKind::Installer)))
                    .then_with(|| b.size_bytes.cmp(&a.size_bytes))
            });
            let display_name = items[0].display_name.clone();
            let item_ids = items.into_iter().map(|i| i.id.clone()).collect();
            DuplicateGroup {
                key,
                display_name,
                item_ids,
            }
        })
        .collect();

    result.sort_by(|a, b| a.display_name.to_lowercase().cmp(&b.display_name.to_lowercase()));
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn parses_real_filenames() {
        let p1 = parse_filename("Clash.Verge_2.5.10_x64-setup.exe", "01_系统工具");
        assert_eq!(p1.version.as_deref(), Some("2.5.10"));
        assert_eq!(p1.arch.as_deref(), Some("x64"));
        assert_eq!(p1.canonical_key, "clashverge");

        let p2 = parse_filename("QQ音乐_22.8.1.exe", "05_通讯与网盘");
        let p3 = parse_filename("QQMusic_Setup_2281.exe", "05_通讯与网盘");
        assert_eq!(p2.canonical_key, p3.canonical_key);

        let p4 = parse_filename("WeChatSetup.exe", "05_通讯与网盘");
        let p5 = parse_filename("微信_4.2.0.exe", "05_通讯与网盘");
        assert_eq!(p4.canonical_key, p5.canonical_key);
    }

    #[test]
    fn scans_real_software_repo_if_present() {
        let repo = PathBuf::from(r"E:\软件仓库");
        if !repo.is_dir() {
            return;
        }
        let start = std::time::Instant::now();
        let snap = scan_repository(&repo).expect("scan should succeed");
        let elapsed = start.elapsed();
        println!(
            "Scanned {} packages across {} categories, {} duplicate groups in {:?}",
            snap.packages.len(),
            snap.categories.len(),
            snap.duplicates.len(),
            elapsed
        );
        // Should skip 00_清单 and .ini/.U27G3X
        assert!(snap.categories.iter().all(|c| c.id != "00_清单"));
        assert!(snap.packages.iter().all(|p| p.extension != "ini" && p.extension != "u27g3x"));
        assert!(snap.packages.len() >= 130);
        // Known duplicates in E:\软件仓库: geek, PotPlayer, QQMusic/QQ音乐, WeChat/微信, CC-Switch, etc.
        assert!(snap.duplicates.len() >= 5);
        for d in &snap.duplicates {
            println!("  DUP [{}]: {:?}", d.display_name, d.item_ids);
        }
        let installed_count = snap.packages.iter().filter(|p| p.installed).count();
        println!("Matched installed apps on this PC: {}", installed_count);
    }
}
