use crate::config::{load_config, save_config};
use std::fs;
use std::path::{Path, PathBuf};

fn validate_filename(name: &str) -> Result<(), String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("文件名不能为空".to_string());
    }
    let invalid = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];
    if trimmed.chars().any(|c| invalid.contains(&c) || c.is_control()) {
        return Err("文件名包含 Windows 非法字符".to_string());
    }
    if trimmed == "." || trimmed == ".." {
        return Err("非法文件名".to_string());
    }
    Ok(())
}

pub fn resolve_package_path(repo_root: &Path, package_id: &str) -> PathBuf {
    let mut path = repo_root.to_path_buf();
    for part in package_id.split('/') {
        if !part.is_empty() && part != "." && part != ".." {
            path.push(part);
        }
    }
    path
}

fn unique_dest_path(dir: &Path, file_name: &str) -> PathBuf {
    let candidate = dir.join(file_name);
    if !candidate.exists() {
        return candidate;
    }
    let stem = Path::new(file_name)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| file_name.to_string());
    let ext = Path::new(file_name)
        .extension()
        .map(|e| format!(".{}", e.to_string_lossy()))
        .unwrap_or_default();

    for i in 1..1000 {
        let next = dir.join(format!("{stem} ({i}){ext}"));
        if !next.exists() {
            return next;
        }
    }
    candidate
}

pub fn import_files(
    repo_root: &Path,
    source_paths: &[String],
    target_category_id: &str,
) -> Result<Vec<String>, String> {
    let dest_dir = if target_category_id.is_empty() {
        repo_root.to_path_buf()
    } else {
        repo_root.join(target_category_id)
    };
    if !dest_dir.is_dir() {
        fs::create_dir_all(&dest_dir).map_err(|e| format!("创建目标分类目录失败: {e}"))?;
    }

    let mut imported_ids = Vec::new();
    for raw in source_paths {
        let src = Path::new(raw);
        if !src.is_file() {
            continue;
        }
        let Some(fname) = src.file_name().map(|n| n.to_string_lossy().to_string()) else {
            continue;
        };

        // Avoid copying a file onto itself
        if let (Ok(c_src), Ok(c_dst)) = (fs::canonicalize(src), fs::canonicalize(&dest_dir)) {
            if c_src.parent() == Some(c_dst.as_path()) {
                let rel = if target_category_id.is_empty() {
                    fname
                } else {
                    format!("{target_category_id}/{fname}")
                };
                imported_ids.push(rel);
                continue;
            }
        }

        let dst = unique_dest_path(&dest_dir, &fname);
        fs::copy(src, &dst).map_err(|e| format!("导入 {fname} 失败: {e}"))?;
        let final_name = dst
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or(fname);
        let rel = if target_category_id.is_empty() {
            final_name
        } else {
            format!("{target_category_id}/{final_name}")
        };
        imported_ids.push(rel);
    }

    Ok(imported_ids)
}

pub fn move_package(
    repo_root: &Path,
    package_id: &str,
    target_category_id: &str,
) -> Result<String, String> {
    let src = resolve_package_path(repo_root, package_id);
    if !src.is_file() {
        return Err("源文件不存在".to_string());
    }
    let file_name = src
        .file_name()
        .ok_or("无效源文件名")?
        .to_string_lossy()
        .to_string();

    let dest_dir = if target_category_id.is_empty() {
        repo_root.to_path_buf()
    } else {
        repo_root.join(target_category_id)
    };
    if !dest_dir.is_dir() {
        fs::create_dir_all(&dest_dir).map_err(|e| format!("目标目录不存在: {e}"))?;
    }

    let dest = unique_dest_path(&dest_dir, &file_name);
    if src == dest {
        return Ok(package_id.to_string());
    }

    if fs::rename(&src, &dest).is_err() {
        fs::copy(&src, &dest).map_err(|e| format!("移动文件失败: {e}"))?;
        fs::remove_file(&src).map_err(|e| format!("清理原文件失败: {e}"))?;
    }

    let final_name = dest
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or(file_name);
    let new_id = if target_category_id.is_empty() {
        final_name
    } else {
        format!("{target_category_id}/{final_name}")
    };

    rewrite_config_id(repo_root, package_id, Some(&new_id));
    Ok(new_id)
}

pub fn rename_package(
    repo_root: &Path,
    package_id: &str,
    new_name: &str,
) -> Result<String, String> {
    validate_filename(new_name)?;
    let src = resolve_package_path(repo_root, package_id);
    if !src.is_file() {
        return Err("源文件不存在".to_string());
    }
    let parent = src.parent().ok_or("无效路径")?;

    let mut target_name = new_name.trim().to_string();
    // Keep original extension if user omitted it
    if Path::new(&target_name).extension().is_none() {
        if let Some(ext) = src.extension() {
            target_name.push('.');
            target_name.push_str(&ext.to_string_lossy());
        }
    }

    let dest = parent.join(&target_name);
    if dest == src {
        return Ok(package_id.to_string());
    }
    if dest.exists() {
        return Err(format!("已存在同名文件: {target_name}"));
    }

    fs::rename(&src, &dest).map_err(|e| format!("重命名失败: {e}"))?;

    let category_id = package_id
        .rsplit_once('/')
        .map(|(cat, _)| cat)
        .unwrap_or("");
    let new_id = if category_id.is_empty() {
        target_name
    } else {
        format!("{category_id}/{target_name}")
    };

    rewrite_config_id(repo_root, package_id, Some(&new_id));
    Ok(new_id)
}

pub fn trash_packages(repo_root: &Path, package_ids: &[String]) -> Result<usize, String> {
    let mut paths = Vec::new();
    for id in package_ids {
        let p = resolve_package_path(repo_root, id);
        if p.exists() {
            paths.push(p);
        }
    }
    if paths.is_empty() {
        return Ok(0);
    }

    let count = paths.len();
    trash::delete_all(&paths).map_err(|e| format!("移入回收站失败: {e}"))?;

    for id in package_ids {
        rewrite_config_id(repo_root, id, None);
    }
    Ok(count)
}

pub fn create_category(repo_root: &Path, folder_name: &str) -> Result<String, String> {
    validate_filename(folder_name)?;
    let trimmed = folder_name.trim();
    let dir = repo_root.join(trimmed);
    if dir.exists() {
        return Err(format!("分类目录已存在: {trimmed}"));
    }
    fs::create_dir_all(&dir).map_err(|e| format!("创建分类失败: {e}"))?;
    Ok(trimmed.to_string())
}

pub fn reveal_in_explorer(full_path: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::process::Command;
        let path = Path::new(full_path);
        if path.is_dir() {
            Command::new("explorer.exe")
                .arg(full_path)
                .spawn()
                .map_err(|e| format!("打开资源管理器失败: {e}"))?;
        } else {
            Command::new("explorer.exe")
                .arg(format!("/select,{full_path}"))
                .spawn()
                .map_err(|e| format!("定位文件失败: {e}"))?;
        }
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = full_path;
        Err("仅支持 Windows".to_string())
    }
}

fn rewrite_config_id(repo_root: &Path, old_id: &str, new_id: Option<&str>) {
    let mut cfg = load_config(repo_root);
    let mut changed = false;

    for profile in &mut cfg.profiles {
        if let Some(replacement) = new_id {
            for item in &mut profile.items {
                if item == old_id {
                    *item = replacement.to_string();
                    changed = true;
                }
            }
        } else {
            let before = profile.items.len();
            profile.items.retain(|i| i != old_id);
            if profile.items.len() != before {
                changed = true;
            }
        }
    }

    if let Some(ov) = cfg.package_overrides.remove(old_id) {
        changed = true;
        if let Some(replacement) = new_id {
            cfg.package_overrides.insert(replacement.to_string(), ov);
        }
    }

    if changed {
        let _ = save_config(repo_root, &cfg);
    }
}
