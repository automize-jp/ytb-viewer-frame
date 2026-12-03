# YouTube Frame-by-Frame Viewer

**English** · [Tiếng Việt](i18n/README_vi.md) · [日本語](i18n/README_ja.md) · [简体中文](i18n/README_cn.md) · [한국어](i18n/README_kr.md)

[![YouTube Frame-by-Frame Viewer — promotional banner](store-assets/promo-marquee.png)](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)

Inspect YouTube videos frame by frame directly in Chrome. Pause at the current timestamp, compare nearby frames, inspect fine details, and export individual frames without leaving the player.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)**

## Features

- **Frame stepping:** move backward or forward by 1, 5 or 10 frames, using `requestVideoFrameCallback` to help verify decoded frames.
- **FPS detection:** automatic detection with manual FPS selection when needed.
- **Filmstrip:** scan ±4, ±6 or ±10 frames around the current timestamp and click thumbnails to jump to a frame.
- **Timestamp analysis:** pin a reference timestamp (ts₀), compare frame and millisecond offsets, and jump to a timestamp (`01:23.450`) or frame number (`#2500`).
- **Zoom, rotation, and flip:** inspect details with a zoom loupe (1×, 2×, 4×, 8× presets), pan, zoom and rotate the video around the cursor, or flip the video horizontally and vertically.
- **PNG export:** save the currently displayed frame locally.
- **Player controls:** docked or floating viewer, fullscreen support, playback speed and video quality selection, and remembered viewer state.
- **Customizable shortcut and multilingual interface:** English, Vietnamese, Japanese, Simplified Chinese and Korean.

## Feature walkthrough

### 1. Frame-by-frame playback

Pause at the current timestamp and use the docked controls to step by ±1, ±5 or ±10 frames. Adjust FPS, playback speed and video quality without leaving YouTube.

![Frame-by-frame playback](store-assets/screenshots/01-frame-viewer.png)

### 2. Filmstrip preview

Choose a scan radius (±4, ±6 or ±10 frames) and select Scan Strip. Compare nearby thumbnails and click a frame to jump directly to it.

![Filmstrip preview](store-assets/screenshots/02-filmstrip.png)

### 3. Zoom, rotation, and flip

Use Shift + mouse wheel to zoom around the cursor and Shift + Alt + mouse wheel to rotate. Drag the zoomed video to pan, toggle horizontal/vertical flip from the viewer toolbar (or `H` / `V`), or use the zoom loupe to inspect fine details.

![Zoom and rotation](store-assets/screenshots/03-zoom-rotate.png)

### 4. Timestamp and frame analysis

Pin a reference timestamp (ts₀), then step through the video to compare offsets in frames and milliseconds. Click the timestamp display to jump to a specific time or frame number; use Save PNG to export the current frame.

![Timestamp and frame analysis](store-assets/screenshots/04-frame-analysis.png)

### 5. Settings and shortcuts

Open the extension popup to configure the viewer and its toggle shortcut, select the interface language, and review available keyboard shortcuts.

![Settings and shortcuts](store-assets/screenshots/05-settings.png)

## Getting started

1. Install the extension from the Chrome Web Store.
2. Open a YouTube video.
3. Click the Frame Viewer control or press `Alt + Shift + F` (`Option + Shift + F` on macOS) to open the viewer at the current timestamp.
4. Use the frame controls or keyboard shortcuts to inspect the video.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt + Shift + F` / `Option + Shift + F` (macOS) | Open / close the viewer (customizable) |
| `←` / `→` / `,` / `.` | Step backward / forward 1 frame |
| `Shift + ←` / `Shift + →` | Step backward / forward 5 frames |
| `Space` | Play / pause |
| `A` / `R` | Pin ts₀ / return to ts₀ |
| `C` / `S` | Scan filmstrip / save PNG |
| `H` / `V` | Flip video horizontally / vertically |
| `Shift + Wheel` | Zoom around the cursor |
| `Shift + Alt + Wheel` | Rotate around the cursor |
| `Esc` | Close the viewer |

## Development

To load the source locally:

1. Clone or download this repository.
2. Open `chrome://extensions/` and enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` directory.

Run the automated tests:

```bash
npm test
```

## Privacy and limitations

The extension processes video frames in the browser and saves exported PNGs locally. Frame accuracy and availability depend on the video, browser, and YouTube player; DRM-protected or otherwise restricted content may not be accessible. This is an independent extension by Automize, not affiliated with or endorsed by Google or YouTube. Respect copyright and applicable terms when using exported frames.
