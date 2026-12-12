use crate::config::{ensure_meta_dirs, icons_dir};
use std::fs;
use std::path::Path;

/// Returns cached PNG bytes for the given file, extracting via Win32 Shell API if needed.
pub fn get_or_extract_icon_png(
    repo_root: &Path,
    file_path: &Path,
    icon_key: &str,
) -> Result<Vec<u8>, String> {
    let cache_dir = icons_dir(repo_root);
    let cache_file = cache_dir.join(format!("{icon_key}.png"));

    if let Ok(bytes) = fs::read(&cache_file) {
        if !bytes.is_empty() {
            return Ok(bytes);
        }
    }

    let png_bytes = extract_icon_png_win32(file_path)?;

    if ensure_meta_dirs(repo_root).is_ok() {
        let _ = fs::write(&cache_file, &png_bytes);
    }

    Ok(png_bytes)
}

#[cfg(windows)]
fn extract_icon_png_win32(file_path: &Path) -> Result<Vec<u8>, String> {
    use image::{ImageBuffer, ImageFormat, Rgba};
    use std::io::Cursor;
    use std::os::windows::ffi::OsStrExt;
    use windows::core::PCWSTR;
    use windows::Win32::Graphics::Gdi::{
        CreateCompatibleDC, DeleteDC, DeleteObject, GetDIBits, GetObjectW, BITMAP, BITMAPINFO,
        BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS,
    };
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_APARTMENTTHREADED};
    use windows::Win32::UI::Controls::{IImageList, ILD_TRANSPARENT};
    use windows::Win32::UI::Shell::{
        SHGetFileInfoW, SHGetImageList, SHFILEINFOW, SHGFI_ICON, SHGFI_LARGEICON,
        SHGFI_SYSICONINDEX, SHIL_EXTRALARGE,
    };
    use windows::Win32::UI::WindowsAndMessaging::{DestroyIcon, GetIconInfo, HICON, ICONINFO};

    unsafe {
        // Safe to call per-thread; ignore S_FALSE / RPC_E_CHANGED_MODE
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);

        let wide: Vec<u16> = file_path
            .as_os_str()
            .encode_wide()
            .chain(std::iter::once(0))
            .collect();

        // First try 48x48 SHIL_EXTRALARGE via system image list for crisp retina-ready icons
        let mut sfi = SHFILEINFOW::default();
        let mut hicon = HICON::default();

        let res = SHGetFileInfoW(
            PCWSTR(wide.as_ptr()),
            Default::default(),
            Some(&mut sfi),
            std::mem::size_of::<SHFILEINFOW>() as u32,
            SHGFI_SYSICONINDEX,
        );

        if res != 0 {
            if let Ok(img_list) = SHGetImageList::<IImageList>(SHIL_EXTRALARGE as i32) {
                if let Ok(extracted) = img_list.GetIcon(sfi.iIcon, ILD_TRANSPARENT.0) {
                    if !extracted.is_invalid() {
                        hicon = extracted;
                    }
                }
            }
        }

        // Fallback to standard SHGFI_ICON | SHGFI_LARGEICON (32x32)
        if hicon.is_invalid() {
            let mut fallback_sfi = SHFILEINFOW::default();
            let fb = SHGetFileInfoW(
                PCWSTR(wide.as_ptr()),
                Default::default(),
                Some(&mut fallback_sfi),
                std::mem::size_of::<SHFILEINFOW>() as u32,
                SHGFI_ICON | SHGFI_LARGEICON,
            );
            if fb != 0 && !fallback_sfi.hIcon.is_invalid() {
                hicon = fallback_sfi.hIcon;
            }
        }

        if hicon.is_invalid() {
            return Err("无法提取文件图标".to_string());
        }

        let mut icon_info = ICONINFO::default();
        let got_info = GetIconInfo(hicon, &mut icon_info).is_ok();
        let _ = DestroyIcon(hicon);

        if !got_info {
            return Err("GetIconInfo 失败".to_string());
        }

        let hbm_color = icon_info.hbmColor;
        let hbm_mask = icon_info.hbmMask;

        let cleanup = || {
            if !hbm_color.is_invalid() {
                let _ = DeleteObject(hbm_color.into());
            }
            if !hbm_mask.is_invalid() {
                let _ = DeleteObject(hbm_mask.into());
            }
        };

        if hbm_color.is_invalid() {
            cleanup();
            return Err("图标无颜色位图".to_string());
        }

        let mut bmp = BITMAP::default();
        if GetObjectW(
            hbm_color.into(),
            std::mem::size_of::<BITMAP>() as i32,
            Some(&mut bmp as *mut _ as *mut _),
        ) == 0
        {
            cleanup();
            return Err("GetObjectW 失败".to_string());
        }

        let width = bmp.bmWidth.max(1) as u32;
        let height = bmp.bmHeight.max(1) as u32;

        let hdc = CreateCompatibleDC(None);
        if hdc.is_invalid() {
            cleanup();
            return Err("CreateCompatibleDC 失败".to_string());
        }

        let mut bmi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: width as i32,
                biHeight: -(height as i32), // top-down DIB
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };

        let mut bgra = vec![0u8; (width * height * 4) as usize];
        let lines = GetDIBits(
            hdc,
            hbm_color,
            0,
            height,
            Some(bgra.as_mut_ptr() as *mut _),
            &mut bmi,
            DIB_RGB_COLORS,
        );

        // Check if alpha channel is completely zero (legacy icon relying on mask bitmap)
        let has_alpha = bgra.chunks_exact(4).any(|px| px[3] != 0);
        let mut mask_buf = vec![0u8; (width * height * 4) as usize];
        let mut has_mask = false;
        if !has_alpha && !hbm_mask.is_invalid() {
            let mask_lines = GetDIBits(
                hdc,
                hbm_mask,
                0,
                height,
                Some(mask_buf.as_mut_ptr() as *mut _),
                &mut bmi,
                DIB_RGB_COLORS,
            );
            has_mask = mask_lines > 0;
        }

        let _ = DeleteDC(hdc);
        cleanup();

        if lines == 0 {
            return Err("GetDIBits 读取像素失败".to_string());
        }

        let mut rgba = vec![0u8; (width * height * 4) as usize];
        for i in 0..(width * height) as usize {
            let b = bgra[i * 4];
            let g = bgra[i * 4 + 1];
            let r = bgra[i * 4 + 2];
            let a = if has_alpha {
                bgra[i * 4 + 3]
            } else if has_mask {
                // In AND mask, white (255) = transparent, black (0) = opaque
                if mask_buf[i * 4] == 0 { 255 } else { 0 }
            } else {
                255
            };
            rgba[i * 4] = r;
            rgba[i * 4 + 1] = g;
            rgba[i * 4 + 2] = b;
            rgba[i * 4 + 3] = a;
        }

        let img: ImageBuffer<Rgba<u8>, Vec<u8>> =
            ImageBuffer::from_raw(width, height, rgba).ok_or("构造图像缓冲失败")?;
        let mut out = Cursor::new(Vec::new());
        img.write_to(&mut out, ImageFormat::Png)
            .map_err(|e| format!("PNG 编码失败: {e}"))?;
        Ok(out.into_inner())
    }
}

#[cfg(not(windows))]
fn extract_icon_png_win32(_file_path: &Path) -> Result<Vec<u8>, String> {
    Err("仅 Windows 支持原生图标提取".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn extracts_icon_from_real_exe_if_present() {
        let exe = PathBuf::from(r"E:\软件仓库\01_系统工具\7-Zip_26.06.exe");
        if !exe.is_file() {
            return;
        }
        let png = extract_icon_png_win32(&exe).expect("should extract png");
        assert!(png.starts_with(b"\x89PNG\r\n\x1a\n"));
        assert!(png.len() > 200);
        println!("Extracted 7-Zip icon PNG: {} bytes", png.len());
    }
}
