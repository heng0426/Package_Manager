use std::collections::HashMap;

#[derive(Debug, Clone)]
pub struct InstalledApp {
    pub display_name: String,
    pub display_version: Option<String>,
    pub normalized: String,
    pub canonical: String,
}

#[derive(Debug, Default)]
pub struct InstalledIndex {
    by_canonical: HashMap<String, InstalledApp>,
    apps: Vec<InstalledApp>,
}

impl InstalledIndex {
    pub fn scan() -> Self {
        let mut idx = Self::default();
        #[cfg(windows)]
        {
            use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, KEY_READ};
            use winreg::RegKey;

            let paths = [
                (
                    HKEY_LOCAL_MACHINE,
                    r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall",
                ),
                (
                    HKEY_LOCAL_MACHINE,
                    r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall",
                ),
                (
                    HKEY_CURRENT_USER,
                    r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall",
                ),
            ];

            for (root_hkey, subkey_path) in paths {
                let root = RegKey::predef(root_hkey);
                let Ok(uninstall_key) = root.open_subkey_with_flags(subkey_path, KEY_READ) else {
                    continue;
                };
                for sub_name in uninstall_key.enum_keys().flatten() {
                    let Ok(app_key) = uninstall_key.open_subkey_with_flags(&sub_name, KEY_READ)
                    else {
                        continue;
                    };
                    let Ok(display_name) = app_key.get_value::<String, _>("DisplayName") else {
                        continue;
                    };
                    let display_name = display_name.trim().to_string();
                    if display_name.is_empty() {
                        continue;
                    }
                    let display_version = app_key
                        .get_value::<String, _>("DisplayVersion")
                        .ok()
                        .map(|v| v.trim().to_string())
                        .filter(|v| !v.is_empty());

                    let normalized = normalize_name(&display_name);
                    if normalized.is_empty() {
                        continue;
                    }
                    let canonical = canonicalize_app_name(&display_name);
                    let entry = InstalledApp {
                        display_name,
                        display_version,
                        normalized,
                        canonical: canonical.clone(),
                    };
                    if !canonical.is_empty() {
                        idx.by_canonical
                            .entry(canonical)
                            .or_insert_with(|| entry.clone());
                    }
                    idx.apps.push(entry);
                }
            }
        }
        idx
    }

    pub fn find_match(&self, canonical_key: &str, display_name: &str) -> Option<&InstalledApp> {
        if canonical_key.is_empty() || is_generic_name(canonical_key) {
            return None;
        }

        if let Some(hit) = self.by_canonical.get(canonical_key) {
            return Some(hit);
        }

        // Secondary careful match: exact normalized display name
        let norm_pkg = normalize_name(display_name);
        if norm_pkg.len() >= 4 {
            if let Some(hit) = self.apps.iter().find(|a| a.normalized == norm_pkg) {
                return Some(hit);
            }
        }

        // Safe prefix/substring match only for reasonably specific keys (>= 5 chars)
        if canonical_key.len() >= 5 {
            if let Some(hit) = self.apps.iter().find(|a| {
                a.normalized == canonical_key
                    || a.canonical == canonical_key
                    || (a.normalized.starts_with(canonical_key)
                        && a.normalized.len() <= canonical_key.len() + 12)
            }) {
                return Some(hit);
            }
        }

        None
    }
}

pub fn is_generic_name(key: &str) -> bool {
    matches!(
        key,
        "setup"
            | "setupfiles"
            | "installer"
            | "install"
            | "driver"
            | "patch"
            | "update"
            | "tool"
            | "tools"
            | "win工具"
            | "其他"
    )
}

pub fn normalize_name(raw: &str) -> String {
    raw.chars()
        .filter(|c| c.is_alphanumeric() || ('\u{4e00}'..='\u{9fff}').contains(c))
        .flat_map(|c| c.to_lowercase())
        .collect()
}

/// Maps package/installed names (Chinese & English variants) to a canonical identity key.
pub fn canonicalize_app_name(raw: &str) -> String {
    let norm = normalize_name(raw);
    if norm.is_empty() {
        return String::new();
    }

    // Specific rules checked in priority order (more specific patterns before shorter ones)
    let rules: &[(&[&str], &str)] = &[
        (&["qqmusic", "qq音乐"], "qqmusic"),
        (&["wechat", "微信"], "wechat"),
        (&["weixin"], "wechat"),
        (&["baidunetdisk", "百度网盘"], "baidunetdisk"),
        (&["quarkclouddrive", "quark", "夸克网盘"], "quarkclouddrive"),
        (&["feishu", "lark", "飞书"], "feishu"),
        (&["wemeet", "tencentmeeting", "腾讯会议"], "wemeet"),
        (&["doubao", "豆包"], "doubao"),
        (&["douyindownloader"], "douyindownloader"),
        (&["douyin", "抖音"], "douyin"),
        (&["bilibili", "哔哩哔哩"], "bilibili"),
        (&["sogouinput", "sogou", "搜狗拼音", "搜狗输入法"], "sogouinput"),
        (&["youdaodict", "youdao", "有道翻译", "网易有道"], "youdao"),
        (&["uuremote", "网易uu远程"], "uuremote"),
        (&["visualstudio", "vscode"], "vscode"),
        (&["7zip", "7z"], "7zip"),
        (&["360zip", "360压缩"], "360zip"),
        (&["googlechrome", "chrome"], "chrome"),
        (&["mozillafirefox", "firefox"], "firefox"),
        (&["potplayer"], "potplayer"),
        (&["clashverge"], "clashverge"),
        (&["ccswitch"], "ccswitch"),
        (&["msiafterburner"], "msiafterburner"),
        (&["snipaste"], "snipaste"),
        (&["wiztree"], "wiztree"),
        (&["everything"], "everything"),
        (&["localsend"], "localsend"),
        (&["xmind"], "xmind"),
        (&["typora"], "typora"),
        (&["finalshell"], "finalshell"),
        (&["beyondcompare", "bcompare"], "bcompare"),
        (&["steam"], "steam"),
        (&["epicgames"], "epicgames"),
        (&["wegame"], "wegame"),
        (&["vmwareworkstation", "vmware"], "vmwareworkstation"),
        (&["geekuninstaller", "geek"], "geek"),
        (&["ccleaner"], "ccleaner"),
        (&["spacesniffer"], "spacesniffer"),
        (&["todesk"], "todesk"),
        (&["xunlei", "thunder", "迅雷"], "xunlei"),
        (&["heukms", "heuwindowsoffice"], "heukms"),
        (&["officetool"], "officetool"),
        (&["adobephotoshop", "ps2024", "ps2025", "photoshop"], "photoshop"),
        (&["adobelightroom", "lightroomclassic", "lrc2024", "lrc2025"], "lightroom"),
        (&["adobeaftereffects", "ae2023", "ae2024", "aftereffects"], "aftereffects"),
        (&["adobecameraraw"], "adobecameraraw"),
        (&["adobedngconverter"], "adobedngconverter"),
        (&["davinciresolve"], "davinciresolve"),
        (&["jianying", "剪映"], "jianying"),
        (&["androidstudio"], "androidstudio"),
        (&["nodejs", "nodev"], "nodejs"),
        (&["git"], "git"),
        (&["pythonmanager", "python3"], "python"),
        (&["trae"], "trae"),
        (&["workbuddyswitch"], "workbuddyswitch"),
        (&["workbuddy"], "workbuddy"),
        (&["foxitpdfreader", "foxitreader"], "foxitreader"),
        (&["rainmeter"], "rainmeter"),
        (&["aida64"], "aida64"),
        (&["cpuz"], "cpuz"),
        (&["gpuz"], "gpuz"),
        (&["furmark"], "furmark"),
        (&["trafficmonitor"], "trafficmonitor"),
        (&["qtscrcpy"], "qtscrcpy"),
        (&["openspeedy"], "openspeedy"),
        (&["dlssswapper", "dlss5swapper"], "dlssswapper"),
        (&["snowshot"], "snowshot"),
        (&["telegramdesktop", "tsetup"], "telegram"),
        (&["brimdeck"], "brimdeck"),
        (&["daozai"], "daozai"),
        (&["screenferry"], "screenferry"),
        (&["razersynapse"], "razersynapse"),
        (&["gigabytecontrolcenter"], "gigabytecontrolcenter"),
        (&["flydigispacestation"], "flydigispacestation"),
        (&["edifiertempohub"], "edifiertempohub"),
        (&["ktcmonitorcontrolcenter", "ktcmcch"], "ktcmcc"),
        (&["comfydesktop"], "comfydesktop"),
        (&["lrtimelapse", "lrtpro"], "lrtimelapse"),
        (&["dism"], "dismpp"),
        (&["nvidia", "desktopwin10win1164bitinternationaldch"], "nvidiadriver"),
        (&["ludashi", "鲁大师"], "ludashi"),
        (&["xiaomi", "小米电脑管家"], "xiaomipcmanager"),
        (&["chatgpt"], "chatgpt"),
        (&["qianwen"], "qianwen"),
        (&["readerdesktop"], "readerdesktop"),
        (&["yunxdesktop"], "yunxdesktop"),
        (&["gamecheatsmanager"], "gamecheatsmanager"),
        (&["contextmenumanager"], "contextmenumanager"),
        (&["mycomputermanager"], "mycomputermanager"),
        (&["winhance"], "winhance"),
        (&["fxy"], "fxy"),
        (&["captura"], "captura"),
        (&["qzonearchive"], "qzonearchive"),
    ];

    // Special exact check for QQ so it doesn't collide with QQMusic / Qzone
    if norm == "qq" || norm == "tencentqq" || (norm.starts_with("qq") && norm.chars().nth(2).is_some_and(|c| c.is_ascii_digit())) {
        return "qq".to_string();
    }

    // Special check for Git so "digital", "gigabyte", etc. don't match "git"
    if norm == "git" || norm.starts_with("git2") || norm.starts_with("gitversion") {
        return "git".to_string();
    }

    // Special check for Epic so "posepicker" doesn't match "epic"
    if norm == "epic" || norm.starts_with("epic") {
        return "epicgames".to_string();
    }

    for (patterns, key) in rules {
        if *key == "git" {
            continue;
        }
        for pat in *patterns {
            if norm.contains(pat) {
                return (*key).to_string();
            }
        }
    }

    // Strip common trailing version/arch/installer words to form fallback canonical key
    let stripped = strip_noise_for_key(&norm);
    if stripped.is_empty() {
        norm
    } else {
        stripped
    }
}

fn strip_noise_for_key(norm: &str) -> String {
    let mut s = norm.to_string();
    for suffix in [
        "windowsx64",
        "windowsx86",
        "windowsamd64",
        "win64",
        "win32",
        "amd64",
        "x8664",
        "x64",
        "x86",
        "64bit",
        "32bit",
        "installer",
        "setup",
        "portable",
        "latest",
        "windows",
        "online",
        "full",
        "zhcn",
        "最新版",
        "汉化版",
        "官方无广告版",
        "免v1p",
    ] {
        s = s.replace(suffix, "");
    }
    // Strip trailing digits (versions)
    let trimmed = s.trim_end_matches(|c: char| c.is_ascii_digit() || c == 'v');
    if trimmed.len() >= 2 {
        trimmed.to_string()
    } else {
        s
    }
}
