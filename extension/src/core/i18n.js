(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.YTI18n = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SUPPORTED_LANGUAGES = ['vi', 'en', 'ja', 'ko', 'zh-CN'];
  const DEFAULT_FALLBACK = 'en';

  const LANGUAGE_OPTIONS = [
    { value: 'auto', nativeLabel: null },
    { value: 'vi', nativeLabel: 'Tiếng Việt' },
    { value: 'en', nativeLabel: 'English' },
    { value: 'ja', nativeLabel: '日本語' },
    { value: 'ko', nativeLabel: '한국어' },
    { value: 'zh-CN', nativeLabel: '简体中文' },
  ];

  const MESSAGES = {
    vi: {
      'lang.label': 'Ngôn ngữ',
      'lang.auto': 'Tự động (Trình duyệt)',

      'common.or': 'hoặc',

      'popup.subtitle': 'Xem YouTube từng frame tại ts hiện tại',
      'popup.status.checking': 'Đang kiểm tra',
      'popup.status.waiting': 'Chờ video',
      'popup.status.open': 'Đang mở',
      'popup.status.ready': 'Sẵn sàng',
      'popup.status.notYoutube': 'Ngoài YouTube',
      'popup.emptyBefore': 'Hãy mở một video trên ',
      'popup.emptyAfter': ' để sử dụng Frame-by-Frame Viewer.',
      'popup.videoSearching': 'Đang tìm video...',
      'popup.noVideo': 'Chưa phát hiện video đang phát trên trang này',
      'popup.metric.timestamp': 'Timestamp (ts)',
      'popup.metric.frame': 'Frame #',
      'popup.metric.fps': 'FPS',
      'popup.openViewer': 'Mở Frame Viewer tại ts hiện tại',
      'popup.closeViewer': 'Đóng Frame Viewer',
      'popup.scanStrip': 'Chụp dải frame quanh ts hiện tại',
      'popup.opt.autoMaxQuality': 'Tự chọn độ phân giải cao nhất khi mở viewer',
      'popup.opt.autoScan': 'Tự động quét dải frame (±4f) khi mở viewer',
      'popup.shortcuts.title': 'Phím tắt trên YouTube',
      'popup.shortcuts.toggle': 'Mở / đóng viewer tại ts',
      'popup.shortcuts.step1': 'Lùi / tiến 1 frame',
      'popup.shortcuts.step5': 'Lùi / tiến 5 frames',
      'popup.shortcuts.playPause': 'Phát / Tạm dừng video',
      'popup.shortcuts.pinAnchor': 'Ghim mốc ts₀',
      'popup.shortcuts.jumpAnchor': 'Về ts₀',
      'popup.shortcuts.scan': 'Quét dải frame',
      'popup.shortcuts.savePng': 'Lưu PNG',
      'popup.shortcuts.flipH': 'Lật ngang',
      'popup.shortcuts.flipV': 'Lật dọc',
      'popup.shortcuts.zoom': '(trong video) Zoom tại vị trí chuột',
      'popup.shortcuts.rotate': '(trong video) Xoay quanh chuột',
      'popup.shortcuts.customize': 'Đổi phím tắt trình duyệt',
      'popup.openYoutube': 'Mở YouTube',
      'popup.waitingHint': 'Mở một video bất kỳ (/watch, /shorts, /live) để bắt đầu soi frame.',
      'popup.state.paused': 'TẠM DỪNG',
      'popup.state.playing': 'ĐANG PHÁT',
      'popup.state.live': 'TRỰC TIẾP',
      'popup.scanStripShort': 'Quét dải frame',
      'popup.scanningStrip': 'Đang quét...',
      'popup.savePng': 'Lưu PNG',
      'popup.feedback.stripCaptured': 'Đã chụp {count} frames quanh ts',
      'popup.prefs.title': 'Cài đặt & Phím tắt mở nhanh',
      'popup.shortcut.label': 'Phím tắt Mở / Đóng',
      'popup.shortcut.recordTitle': 'Bấm để nhấn tổ hợp phím mới (Esc để huỷ)',
      'popup.shortcut.recording': 'Nhấn phím...',
      'popup.shortcut.resetTitle': 'Đặt lại phím tắt mặc định',
      'popup.shortcut.needModifier': 'Hãy giữ Ctrl, Alt (⌥) hoặc Cmd (⌘) kèm một phím',

      'launcher.playerTitle': 'Xem từng frame tại ts hiện tại ({shortcut})',
      'launcher.playerAria': 'Frame-by-Frame Viewer ({shortcut})',
      'launcher.belowTitle': 'Mở / đóng Frame-by-Frame Viewer tại thời điểm ts hiện tại ({shortcut})',
      'launcher.open': 'Xem Frame tại ts hiện tại',
      'launcher.close': 'Đóng Frame Viewer',
      'launcher.isOpen': 'Đang mở',

      'viewer.brand': 'Frame Viewer',
      'viewer.tsChipTitle': 'Click để nhập timestamp hoặc #frame (ví dụ: 1:23.5 hoặc #2500)',
      'viewer.jumpPlaceholder': 'ts hoặc #frame',
      'viewer.jumpGo': 'Đi',
      'viewer.jumpCancel': 'Huỷ',
      'viewer.qualityTitle': 'Độ phân giải video hiện tại',
      'viewer.qualitySelectTitle': 'Chọn độ phân giải video',
      'viewer.qualityAuto': 'Tự động',
      'viewer.fpsTitle': 'Chọn FPS để bước frame chính xác',
      'viewer.fpsAuto': 'FPS: Auto',
      'viewer.fpsAutoWithVal': 'FPS: Auto ({value})',
      'viewer.pinAnchor': 'Ghim ts₀',
      'viewer.pinAnchorTitle': 'Ghim mốc ts₀ hiện tại (Phím A)',
      'viewer.jumpAnchor': 'Về ts₀',
      'viewer.jumpAnchorTitle': 'Quay lại mốc ts₀ (Phím R)',
      'viewer.clearAnchorTitle': 'Xoá mốc ts₀',
      'viewer.float': 'Nổi',
      'viewer.dock': 'Gắn dưới player',
      'viewer.floatTitle': 'Chuyển nổi / gắn dưới player',
      'viewer.closeTitle': 'Đóng Frame Viewer (Esc)',
      'viewer.stepBack10Title': 'Lùi 10 frames',
      'viewer.stepBack5Title': 'Lùi 5 frames (Shift+←)',
      'viewer.stepBack1Title': 'Lùi 1 frame (← hoặc ,)',
      'viewer.playPauseTitle': 'Phát / Tạm dừng (Space)',
      'viewer.playBtn': '▶ Phát',
      'viewer.pauseBtn': '⏸ Dừng',
      'viewer.stepFwd1Title': 'Tiến 1 frame (→ hoặc .)',
      'viewer.stepFwd5Title': 'Tiến 5 frames (Shift+→)',
      'viewer.stepFwd10Title': 'Tiến 10 frames',
      'viewer.speedTitle': 'Tốc độ phát (0.1x – 2x / 4x Premium)',
      'viewer.speedDownTitle': 'Giảm tốc độ phát',
      'viewer.speedUpTitle': 'Tăng tốc độ phát',
      'viewer.zoomBtn': 'Soi Zoom',
      'viewer.zoomBtnTitle': 'Phóng to frame hiện tại để soi chi tiết',
      'viewer.flipHTitle': 'Lật ngang video (Phím H)',
      'viewer.flipVTitle': 'Lật dọc video (Phím V)',
      'viewer.resetTransformTitle': 'Đặt lại zoom/xoay/lật trực tiếp trên video',
      'viewer.savePngBtn': 'Lưu PNG',
      'viewer.savePngTitle': 'Tải frame hiện tại thành PNG (Phím S)',
      'viewer.radiusTitle': 'Số frame chụp mỗi bên quanh ts',
      'viewer.scanBtn': 'Quét dải frame',
      'viewer.scanBtnTitle': 'Chụp dải frame quanh timestamp hiện tại (Phím C)',
      'viewer.zoomInfoInit': 'Zoom 2x · Kéo để di chuyển',
      'viewer.zoomInfo': 'Zoom {scale}x · Kéo chuột để soi chi tiết (cuộn để phóng to/thu nhỏ)',
      'viewer.zoomCenter': 'Căn giữa',
      'viewer.filmstripTitle': 'Dải frame quanh ts',
      'viewer.filmstripScanning': 'Đang quét các frame quanh ts...',
      'viewer.filmstripProgress': 'Đang chụp frame {current}/{total} ({offset}f)...',
      'viewer.filmstripSummary': '{count} frames quanh ts {origin} ({fps} fps)',
      'viewer.scanCancel': 'Huỷ quét',
      'viewer.stripHide': 'Ẩn dải',
      'viewer.hint.step1': '±1 frame',
      'viewer.hint.step5': '±5 frames',
      'viewer.hint.videoZoom': '(trên video): Zoom tại chuột',
      'viewer.hint.videoRotate': '(trên video): Xoay',
      'viewer.hint.pin': 'Ghim ts₀',
      'viewer.hint.jumpAnchor': 'Về ts₀',
      'viewer.hint.scan': 'Quét dải',
      'viewer.hint.savePng': 'Lưu PNG',
      'viewer.hint.close': 'Đóng',
      'viewer.hint.toggle': 'Mở / đóng',
      'viewer.shortcutsToggleTitle': 'Hiện / ẩn bảng phím tắt',
      'viewer.dragTitle': 'Kéo để di chuyển bảng (nhấp đúp để căn giữa)',

      'banner.invalidJump': 'Định dạng không hợp lệ. Nhập ví dụ 01:23.450 hoặc #2500.',
      'banner.savedPng': 'Đã lưu {filename}',
      'banner.scanFailed': 'Không thể quét dải frame.',
      'banner.maxQualitySwitched': 'Đang chuyển lên độ phân giải cao nhất ({quality})',
      'banner.qualityChanged': 'Đã chuyển độ phân giải: {quality}',

      'transform.reset': 'Đặt lại',
      'transform.pan': 'Dịch chuyển',

      'error.videoNotReadyCapture': 'Video chưa sẵn sàng để chụp frame.',
      'error.drmOrCorsPixel': 'Video có bảo vệ DRM hoặc nguồn bị hạn chế CORS nên không thể đọc pixel.',
      'error.videoNotFound': 'Không tìm thấy video.',
      'error.videoNotReady': 'Video chưa sẵn sàng.',
      'error.noValidFrames': 'Không có frame hợp lệ quanh timestamp hiện tại.',
      'error.drmOrCorsThumb': 'Video được bảo vệ DRM hoặc bị hạn chế CORS nên không thể chụp thumbnail.',
    },

    en: {
      'lang.label': 'Language',
      'lang.auto': 'Auto (Browser)',

      'common.or': 'or',

      'popup.subtitle': 'Inspect YouTube frame by frame at current ts',
      'popup.status.checking': 'Checking',
      'popup.status.waiting': 'Waiting',
      'popup.status.open': 'Open',
      'popup.status.ready': 'Ready',
      'popup.status.notYoutube': 'Not YouTube',
      'popup.emptyBefore': 'Open a video on ',
      'popup.emptyAfter': ' to use the Frame-by-Frame Viewer.',
      'popup.videoSearching': 'Looking for video...',
      'popup.noVideo': 'No active video detected on this page',
      'popup.metric.timestamp': 'Timestamp (ts)',
      'popup.metric.frame': 'Frame #',
      'popup.metric.fps': 'FPS',
      'popup.openViewer': 'Open Frame Viewer at current ts',
      'popup.closeViewer': 'Close Frame Viewer',
      'popup.scanStrip': 'Capture frame strip around current ts',
      'popup.opt.autoMaxQuality': 'Auto-select highest quality when opening viewer',
      'popup.opt.autoScan': 'Auto-scan frame strip (±4f) when opening viewer',
      'popup.shortcuts.title': 'YouTube Shortcuts',
      'popup.shortcuts.toggle': 'Open / close viewer at ts',
      'popup.shortcuts.step1': 'Step back / forward 1 frame',
      'popup.shortcuts.step5': 'Step back / forward 5 frames',
      'popup.shortcuts.playPause': 'Play / Pause video',
      'popup.shortcuts.pinAnchor': 'Pin ts₀ anchor',
      'popup.shortcuts.jumpAnchor': 'Jump to ts₀',
      'popup.shortcuts.scan': 'Scan frame strip',
      'popup.shortcuts.savePng': 'Save PNG',
      'popup.shortcuts.flipH': 'Flip horizontal',
      'popup.shortcuts.flipV': 'Flip vertical',
      'popup.shortcuts.zoom': '(on video) Zoom at cursor',
      'popup.shortcuts.rotate': '(on video) Rotate around cursor',
      'popup.shortcuts.customize': 'Customize browser shortcut',
      'popup.openYoutube': 'Open YouTube',
      'popup.waitingHint': 'Open any video (/watch, /shorts, /live) to inspect frames.',
      'popup.state.paused': 'PAUSED',
      'popup.state.playing': 'PLAYING',
      'popup.state.live': 'LIVE',
      'popup.scanStripShort': 'Scan Strip',
      'popup.scanningStrip': 'Scanning...',
      'popup.savePng': 'Save PNG',
      'popup.feedback.stripCaptured': 'Captured {count} frames around ts',
      'popup.prefs.title': 'Quick Shortcut & Preferences',
      'popup.shortcut.label': 'Open / Close shortcut',
      'popup.shortcut.recordTitle': 'Click to press a new shortcut (Esc to cancel)',
      'popup.shortcut.recording': 'Press keys...',
      'popup.shortcut.resetTitle': 'Reset to default shortcut',
      'popup.shortcut.needModifier': 'Hold Ctrl, Alt (⌥), or Cmd (⌘) plus a key',

      'launcher.playerTitle': 'View frame by frame at current ts ({shortcut})',
      'launcher.playerAria': 'Frame-by-Frame Viewer ({shortcut})',
      'launcher.belowTitle': 'Open / close Frame-by-Frame Viewer at current ts ({shortcut})',
      'launcher.open': 'View Frame at current ts',
      'launcher.close': 'Close Frame Viewer',
      'launcher.isOpen': 'Open',

      'viewer.brand': 'Frame Viewer',
      'viewer.tsChipTitle': 'Click to enter timestamp or #frame (e.g. 1:23.5 or #2500)',
      'viewer.jumpPlaceholder': 'ts or #frame',
      'viewer.jumpGo': 'Go',
      'viewer.jumpCancel': 'Cancel',
      'viewer.qualityTitle': 'Current video resolution',
      'viewer.qualitySelectTitle': 'Select video resolution',
      'viewer.qualityAuto': 'Auto',
      'viewer.fpsTitle': 'Select FPS for accurate frame stepping',
      'viewer.fpsAuto': 'FPS: Auto',
      'viewer.fpsAutoWithVal': 'FPS: Auto ({value})',
      'viewer.pinAnchor': 'Pin ts₀',
      'viewer.pinAnchorTitle': 'Pin current ts₀ anchor (Key A)',
      'viewer.jumpAnchor': 'To ts₀',
      'viewer.jumpAnchorTitle': 'Jump back to ts₀ (Key R)',
      'viewer.clearAnchorTitle': 'Clear ts₀ anchor',
      'viewer.float': 'Float',
      'viewer.dock': 'Dock below player',
      'viewer.floatTitle': 'Toggle floating / docked below player',
      'viewer.closeTitle': 'Close Frame Viewer (Esc)',
      'viewer.stepBack10Title': 'Back 10 frames',
      'viewer.stepBack5Title': 'Back 5 frames (Shift+←)',
      'viewer.stepBack1Title': 'Back 1 frame (← or ,)',
      'viewer.playPauseTitle': 'Play / Pause (Space)',
      'viewer.playBtn': '▶ Play',
      'viewer.pauseBtn': '⏸ Pause',
      'viewer.stepFwd1Title': 'Forward 1 frame (→ or .)',
      'viewer.stepFwd5Title': 'Forward 5 frames (Shift+→)',
      'viewer.stepFwd10Title': 'Forward 10 frames',
      'viewer.speedTitle': 'Playback speed (0.1x – 2x / 4x Premium)',
      'viewer.speedDownTitle': 'Decrease playback speed',
      'viewer.speedUpTitle': 'Increase playback speed',
      'viewer.zoomBtn': 'Zoom Loupe',
      'viewer.zoomBtnTitle': 'Zoom into current frame to inspect details',
      'viewer.flipHTitle': 'Flip video horizontally (Key H)',
      'viewer.flipVTitle': 'Flip video vertically (Key V)',
      'viewer.resetTransformTitle': 'Reset direct video zoom/rotation/flip',
      'viewer.savePngBtn': 'Save PNG',
      'viewer.savePngTitle': 'Download current frame as PNG (Key S)',
      'viewer.radiusTitle': 'Frames to capture on each side of ts',
      'viewer.scanBtn': 'Scan Strip',
      'viewer.scanBtnTitle': 'Capture frame strip around current timestamp (Key C)',
      'viewer.zoomInfoInit': 'Zoom 2x · Drag to pan',
      'viewer.zoomInfo': 'Zoom {scale}x · Drag to pan (scroll to zoom)',
      'viewer.zoomCenter': 'Center',
      'viewer.filmstripTitle': 'Frame strip around ts',
      'viewer.filmstripScanning': 'Scanning frames around ts...',
      'viewer.filmstripProgress': 'Capturing frame {current}/{total} ({offset}f)...',
      'viewer.filmstripSummary': '{count} frames around ts {origin} ({fps} fps)',
      'viewer.scanCancel': 'Cancel scan',
      'viewer.stripHide': 'Hide strip',
      'viewer.hint.step1': '±1 frame',
      'viewer.hint.step5': '±5 frames',
      'viewer.hint.videoZoom': '(on video): Zoom at cursor',
      'viewer.hint.videoRotate': '(on video): Rotate',
      'viewer.hint.pin': 'Pin ts₀',
      'viewer.hint.jumpAnchor': 'To ts₀',
      'viewer.hint.scan': 'Scan strip',
      'viewer.hint.savePng': 'Save PNG',
      'viewer.hint.close': 'Close',
      'viewer.hint.toggle': 'Open / close',
      'viewer.shortcutsToggleTitle': 'Show / hide keyboard shortcuts',
      'viewer.dragTitle': 'Drag to move panel (double-click to re-center)',

      'banner.invalidJump': 'Invalid format. Enter e.g. 01:23.450 or #2500.',
      'banner.savedPng': 'Saved {filename}',
      'banner.scanFailed': 'Unable to scan frame strip.',
      'banner.maxQualitySwitched': 'Switching to highest quality ({quality})',
      'banner.qualityChanged': 'Switched quality: {quality}',

      'transform.reset': 'Reset',
      'transform.pan': 'Pan',

      'error.videoNotReadyCapture': 'Video is not ready to capture a frame.',
      'error.drmOrCorsPixel': 'Video is DRM-protected or CORS-restricted, so pixels cannot be read.',
      'error.videoNotFound': 'Video not found.',
      'error.videoNotReady': 'Video is not ready.',
      'error.noValidFrames': 'No valid frames around current timestamp.',
      'error.drmOrCorsThumb': 'Video is DRM-protected or CORS-restricted, so thumbnails cannot be captured.',
    },

    ja: {
      'lang.label': '言語',
      'lang.auto': '自動 (ブラウザ設定)',

      'common.or': 'または',

      'popup.subtitle': '現在の ts で YouTube を1フレームずつ確認',
      'popup.status.checking': '確認中',
      'popup.status.waiting': '動画待機中',
      'popup.status.open': '表示中',
      'popup.status.ready': '準備完了',
      'popup.status.notYoutube': 'YouTube以外',
      'popup.emptyBefore': '',
      'popup.emptyAfter': ' で動画を開くと Frame-by-Frame Viewer を使用できます。',
      'popup.videoSearching': '動画を検索中...',
      'popup.noVideo': 'このページで再生可能な動画が見つかりません',
      'popup.metric.timestamp': 'タイムスタンプ (ts)',
      'popup.metric.frame': 'フレーム #',
      'popup.metric.fps': 'FPS',
      'popup.openViewer': '現在の ts で Frame Viewer を開く',
      'popup.closeViewer': 'Frame Viewer を閉じる',
      'popup.scanStrip': '現在の ts 前後のフレーム列を取得',
      'popup.opt.autoMaxQuality': '開くときに最高画質を自動選択',
      'popup.opt.autoScan': '開くときにフレーム列 (±4f) を自動スキャン',
      'popup.shortcuts.title': 'YouTube ショートカット',
      'popup.shortcuts.toggle': '現在の ts でビューアーを開閉',
      'popup.shortcuts.step1': '1フレーム戻る / 進む',
      'popup.shortcuts.step5': '5フレーム戻る / 進む',
      'popup.shortcuts.playPause': '再生 / 一時停止',
      'popup.shortcuts.pinAnchor': 'ts₀ を固定',
      'popup.shortcuts.jumpAnchor': 'ts₀ へ戻る',
      'popup.shortcuts.scan': 'フレーム列をスキャン',
      'popup.shortcuts.savePng': 'PNG 保存',
      'popup.shortcuts.flipH': '左右反転',
      'popup.shortcuts.flipV': '上下反転',
      'popup.shortcuts.zoom': '(動画上) カーソル位置でズーム',
      'popup.shortcuts.rotate': '(動画上) カーソル中心に回転',
      'popup.shortcuts.customize': 'ブラウザのショートカットを変更',
      'popup.openYoutube': 'YouTube を開く',
      'popup.waitingHint': '動画ページ (/watch, /shorts, /live) を開くとフレームを確認できます。',
      'popup.state.paused': '一時停止',
      'popup.state.playing': '再生中',
      'popup.state.live': 'ライブ',
      'popup.scanStripShort': '連続フレーム取得',
      'popup.scanningStrip': 'スキャン中...',
      'popup.savePng': 'PNG 保存',
      'popup.feedback.stripCaptured': 'ts 前後の {count} フレームを取得しました',
      'popup.prefs.title': 'ショートカットと自動設定',
      'popup.shortcut.label': '開閉ショートカット',
      'popup.shortcut.recordTitle': 'クリックして新しいショートカットを入力 (Esc で取消)',
      'popup.shortcut.recording': 'キーを入力...',
      'popup.shortcut.resetTitle': 'デフォルトのショートカットに戻す',
      'popup.shortcut.needModifier': 'Ctrl / Alt (⌥) / Cmd (⌘) とキーを同時に押してください',

      'launcher.playerTitle': '現在の ts でコマ送り表示 ({shortcut})',
      'launcher.playerAria': 'Frame-by-Frame Viewer ({shortcut})',
      'launcher.belowTitle': '現在の ts で Frame-by-Frame Viewer を開閉 ({shortcut})',
      'launcher.open': '現在の ts でフレーム表示',
      'launcher.close': 'Frame Viewer を閉じる',
      'launcher.isOpen': '表示中',

      'viewer.brand': 'Frame Viewer',
      'viewer.tsChipTitle': 'クリックしてタイムスタンプまたは #フレーム を入力 (例: 1:23.5 / #2500)',
      'viewer.jumpPlaceholder': 'ts または #frame',
      'viewer.jumpGo': '移動',
      'viewer.jumpCancel': '取消',
      'viewer.qualityTitle': '現在の動画解像度',
      'viewer.qualitySelectTitle': '動画の解像度を選択',
      'viewer.qualityAuto': '自動',
      'viewer.fpsTitle': '正確なコマ送りのための FPS を選択',
      'viewer.fpsAuto': 'FPS: 自動',
      'viewer.fpsAutoWithVal': 'FPS: 自動 ({value})',
      'viewer.pinAnchor': 'ts₀ 固定',
      'viewer.pinAnchorTitle': '現在の ts₀ を基準点として固定 (A キー)',
      'viewer.jumpAnchor': 'ts₀ へ',
      'viewer.jumpAnchorTitle': 'ts₀ へ戻る (R キー)',
      'viewer.clearAnchorTitle': 'ts₀ を解除',
      'viewer.float': 'フローティング',
      'viewer.dock': 'プレーヤー下に固定',
      'viewer.floatTitle': 'フローティング / プレーヤー下固定を切替',
      'viewer.closeTitle': 'Frame Viewer を閉じる (Esc)',
      'viewer.stepBack10Title': '10フレーム戻る',
      'viewer.stepBack5Title': '5フレーム戻る (Shift+←)',
      'viewer.stepBack1Title': '1フレーム戻る (← または ,)',
      'viewer.playPauseTitle': '再生 / 一時停止 (Space)',
      'viewer.playBtn': '▶ 再生',
      'viewer.pauseBtn': '⏸ 停止',
      'viewer.stepFwd1Title': '1フレーム進む (→ または .)',
      'viewer.stepFwd5Title': '5フレーム進む (Shift+→)',
      'viewer.stepFwd10Title': '10フレーム進む',
      'viewer.speedTitle': '再生速度 (0.1x – 2x / 4x Premium)',
      'viewer.speedDownTitle': '再生速度を下げる',
      'viewer.speedUpTitle': '再生速度を上げる',
      'viewer.zoomBtn': '拡大ルーペ',
      'viewer.zoomBtnTitle': '現在のフレームを拡大して詳細確認',
      'viewer.flipHTitle': '動画を左右反転 (H キー)',
      'viewer.flipVTitle': '動画を上下反転 (V キー)',
      'viewer.resetTransformTitle': '動画上のズーム/回転/反転をリセット',
      'viewer.savePngBtn': 'PNG保存',
      'viewer.savePngTitle': '現在のフレームを PNG で保存 (S キー)',
      'viewer.radiusTitle': 'ts の前後に取得するフレーム数',
      'viewer.scanBtn': '連続フレーム取得',
      'viewer.scanBtnTitle': '現在のタイムスタンプ前後のフレーム列を取得 (C キー)',
      'viewer.zoomInfoInit': 'ズーム 2x · ドラッグで移動',
      'viewer.zoomInfo': 'ズーム {scale}x · ドラッグで移動 (ホイールで拡大/縮小)',
      'viewer.zoomCenter': '中央に戻す',
      'viewer.filmstripTitle': 'ts 前後のフレーム列',
      'viewer.filmstripScanning': 'ts 前後のフレームをスキャン中...',
      'viewer.filmstripProgress': 'フレーム取得中 {current}/{total} ({offset}f)...',
      'viewer.filmstripSummary': 'ts {origin} 前後の {count} フレーム ({fps} fps)',
      'viewer.scanCancel': 'スキャン中止',
      'viewer.stripHide': '非表示',
      'viewer.hint.step1': '±1フレーム',
      'viewer.hint.step5': '±5フレーム',
      'viewer.hint.videoZoom': '(動画上): カーソル位置ズーム',
      'viewer.hint.videoRotate': '(動画上): 回転',
      'viewer.hint.pin': 'ts₀ 固定',
      'viewer.hint.jumpAnchor': 'ts₀ へ',
      'viewer.hint.scan': '連続取得',
      'viewer.hint.savePng': 'PNG保存',
      'viewer.hint.close': '閉じる',
      'viewer.hint.toggle': '開閉',
      'viewer.shortcutsToggleTitle': 'ショートカット一覧を表示 / 非表示',
      'viewer.dragTitle': 'ドラッグして移動 (ダブルクリックで中央に戻す)',

      'banner.invalidJump': '形式が無効です。例: 01:23.450 または #2500 を入力してください。',
      'banner.savedPng': '{filename} を保存しました',
      'banner.scanFailed': 'フレーム列をスキャンできませんでした。',
      'banner.maxQualitySwitched': '最高画質 ({quality}) に切り替えています',
      'banner.qualityChanged': '画質を切り替えました: {quality}',

      'transform.reset': 'リセット',
      'transform.pan': 'パン',

      'error.videoNotReadyCapture': 'フレームを取得できる状態ではありません。',
      'error.drmOrCorsPixel': 'DRM 保護または CORS 制限のためピクセルを読み取れません。',
      'error.videoNotFound': '動画が見つかりません。',
      'error.videoNotReady': '動画の準備ができていません。',
      'error.noValidFrames': '現在のタイムスタンプ周辺に有効なフレームがありません。',
      'error.drmOrCorsThumb': 'DRM 保護または CORS 制限のためサムネイルを取得できません。',
    },

    ko: {
      'lang.label': '언어',
      'lang.auto': '자동 (브라우저)',

      'common.or': '또는',

      'popup.subtitle': '현재 ts에서 YouTube를 프레임 단위로 보기',
      'popup.status.checking': '확인 중',
      'popup.status.waiting': '영상 대기',
      'popup.status.open': '열림',
      'popup.status.ready': '준비됨',
      'popup.status.notYoutube': 'YouTube 아님',
      'popup.emptyBefore': '',
      'popup.emptyAfter': ' 에서 동영상을 열면 Frame-by-Frame Viewer를 사용할 수 있습니다.',
      'popup.videoSearching': '동영상 찾는 중...',
      'popup.noVideo': '이 페이지에서 재생 중인 동영상을 찾지 못했습니다',
      'popup.metric.timestamp': '타임스탬프 (ts)',
      'popup.metric.frame': '프레임 #',
      'popup.metric.fps': 'FPS',
      'popup.openViewer': '현재 ts에서 Frame Viewer 열기',
      'popup.closeViewer': 'Frame Viewer 닫기',
      'popup.scanStrip': '현재 ts 주변 프레임 스트립 캡처',
      'popup.opt.autoMaxQuality': '뷰어를 열 때 최고 화질 자동 선택',
      'popup.opt.autoScan': '뷰어를 열 때 프레임 스트립(±4f) 자동 스캔',
      'popup.shortcuts.title': 'YouTube 단축키',
      'popup.shortcuts.toggle': '현재 ts에서 뷰어 열기 / 닫기',
      'popup.shortcuts.step1': '1프레임 뒤로 / 앞으로',
      'popup.shortcuts.step5': '5프레임 뒤로 / 앞으로',
      'popup.shortcuts.playPause': '재생 / 일시정지',
      'popup.shortcuts.pinAnchor': 'ts₀ 기준점 고정',
      'popup.shortcuts.jumpAnchor': 'ts₀로 이동',
      'popup.shortcuts.scan': '프레임 스트립 스캔',
      'popup.shortcuts.savePng': 'PNG 저장',
      'popup.shortcuts.flipH': '좌우 반전',
      'popup.shortcuts.flipV': '상하 반전',
      'popup.shortcuts.zoom': '(영상 위) 커서 위치 확대/축소',
      'popup.shortcuts.rotate': '(영상 위) 커서 기준 회전',
      'popup.shortcuts.customize': '브라우저 단축키 변경',
      'popup.openYoutube': 'YouTube 열기',
      'popup.waitingHint': '동영상 페이지(/watch, /shorts, /live)를 열면 프레임을 확인할 수 있습니다.',
      'popup.state.paused': '일시정지',
      'popup.state.playing': '재생 중',
      'popup.state.live': '라이브',
      'popup.scanStripShort': '스트립 스캔',
      'popup.scanningStrip': '스캔 중...',
      'popup.savePng': 'PNG 저장',
      'popup.feedback.stripCaptured': 'ts 주변 {count}개 프레임을 캡처했습니다',
      'popup.prefs.title': '단축키 및 자동 설정',
      'popup.shortcut.label': '열기 / 닫기 단축키',
      'popup.shortcut.recordTitle': '클릭하여 새 단축키 입력 (Esc로 취소)',
      'popup.shortcut.recording': '키 입력...',
      'popup.shortcut.resetTitle': '기본 단축키로 초기화',
      'popup.shortcut.needModifier': 'Ctrl, Alt(⌥) 또는 Cmd(⌘)와 키를 함께 눌러주세요',

      'launcher.playerTitle': '현재 ts에서 프레임별 보기 ({shortcut})',
      'launcher.playerAria': 'Frame-by-Frame Viewer ({shortcut})',
      'launcher.belowTitle': '현재 ts에서 Frame-by-Frame Viewer 열기 / 닫기 ({shortcut})',
      'launcher.open': '현재 ts에서 프레임 보기',
      'launcher.close': 'Frame Viewer 닫기',
      'launcher.isOpen': '열림',

      'viewer.brand': 'Frame Viewer',
      'viewer.tsChipTitle': '클릭하여 타임스탬프 또는 #프레임 입력 (예: 1:23.5 또는 #2500)',
      'viewer.jumpPlaceholder': 'ts 또는 #frame',
      'viewer.jumpGo': '이동',
      'viewer.jumpCancel': '취소',
      'viewer.qualityTitle': '현재 동영상 해상도',
      'viewer.qualitySelectTitle': '동영상 해상도 선택',
      'viewer.qualityAuto': '자동',
      'viewer.fpsTitle': '정확한 프레임 이동을 위한 FPS 선택',
      'viewer.fpsAuto': 'FPS: 자동',
      'viewer.fpsAutoWithVal': 'FPS: 자동 ({value})',
      'viewer.pinAnchor': 'ts₀ 고정',
      'viewer.pinAnchorTitle': '현재 ts₀ 위치 고정 (A 키)',
      'viewer.jumpAnchor': 'ts₀로',
      'viewer.jumpAnchorTitle': 'ts₀ 위치로 돌아가기 (R 키)',
      'viewer.clearAnchorTitle': 'ts₀ 기준점 해제',
      'viewer.float': '플로팅',
      'viewer.dock': '플레이어 아래 고정',
      'viewer.floatTitle': '플로팅 / 플레이어 아래 고정 전환',
      'viewer.closeTitle': 'Frame Viewer 닫기 (Esc)',
      'viewer.stepBack10Title': '10프레임 뒤로',
      'viewer.stepBack5Title': '5프레임 뒤로 (Shift+←)',
      'viewer.stepBack1Title': '1프레임 뒤로 (← 또는 ,)',
      'viewer.playPauseTitle': '재생 / 일시정지 (Space)',
      'viewer.playBtn': '▶ 재생',
      'viewer.pauseBtn': '⏸ 정지',
      'viewer.stepFwd1Title': '1프레임 앞으로 (→ 또는 .)',
      'viewer.stepFwd5Title': '5프레임 앞으로 (Shift+→)',
      'viewer.stepFwd10Title': '10프레임 앞으로',
      'viewer.speedTitle': '재생 속도 (0.1x – 2x / 4x Premium)',
      'viewer.speedDownTitle': '재생 속도 줄이기',
      'viewer.speedUpTitle': '재생 속도 높이기',
      'viewer.zoomBtn': '확대 보기',
      'viewer.zoomBtnTitle': '현재 프레임을 확대하여 자세히 보기',
      'viewer.flipHTitle': '동영상 좌우 반전 (H 키)',
      'viewer.flipVTitle': '동영상 상하 반전 (V 키)',
      'viewer.resetTransformTitle': '동영상 직접 확대/회전/반전 초기화',
      'viewer.savePngBtn': 'PNG 저장',
      'viewer.savePngTitle': '현재 프레임을 PNG로 다운로드 (S 키)',
      'viewer.radiusTitle': 'ts 양옆으로 캡처할 프레임 수',
      'viewer.scanBtn': '프레임 스캔',
      'viewer.scanBtnTitle': '현재 타임스탬프 주변 프레임 스트립 캡처 (C 키)',
      'viewer.zoomInfoInit': '확대 2x · 드래그하여 이동',
      'viewer.zoomInfo': '확대 {scale}x · 드래그하여 이동 (스크롤로 확대/축소)',
      'viewer.zoomCenter': '가운데 정렬',
      'viewer.filmstripTitle': 'ts 주변 프레임 스트립',
      'viewer.filmstripScanning': 'ts 주변 프레임을 스캔하는 중...',
      'viewer.filmstripProgress': '프레임 캡처 중 {current}/{total} ({offset}f)...',
      'viewer.filmstripSummary': 'ts {origin} 주변 {count}개 프레임 ({fps} fps)',
      'viewer.scanCancel': '스캔 취소',
      'viewer.stripHide': '숨기기',
      'viewer.hint.step1': '±1프레임',
      'viewer.hint.step5': '±5프레임',
      'viewer.hint.videoZoom': '(영상 위): 커서 확대',
      'viewer.hint.videoRotate': '(영상 위): 회전',
      'viewer.hint.pin': 'ts₀ 고정',
      'viewer.hint.jumpAnchor': 'ts₀로',
      'viewer.hint.scan': '스트립 스캔',
      'viewer.hint.savePng': 'PNG 저장',
      'viewer.hint.close': '닫기',
      'viewer.hint.toggle': '열기 / 닫기',
      'viewer.shortcutsToggleTitle': '단축키 안내 표시 / 숨기기',
      'viewer.dragTitle': '드래그하여 이동 (더블클릭하여 중앙 정렬)',

      'banner.invalidJump': '잘못된 형식입니다. 예: 01:23.450 또는 #2500을 입력하세요.',
      'banner.savedPng': '{filename} 저장됨',
      'banner.scanFailed': '프레임 스트립을 스캔할 수 없습니다.',
      'banner.maxQualitySwitched': '최고 화질({quality})로 전환하는 중',
      'banner.qualityChanged': '화질 변경됨: {quality}',

      'transform.reset': '초기화',
      'transform.pan': '이동',

      'error.videoNotReadyCapture': '프레임을 캡처할 준비가 되지 않았습니다.',
      'error.drmOrCorsPixel': 'DRM 보호 또는 CORS 제한으로 픽셀을 읽을 수 없습니다.',
      'error.videoNotFound': '동영상을 찾을 수 없습니다.',
      'error.videoNotReady': '동영상이 준비되지 않았습니다.',
      'error.noValidFrames': '현재 타임스탬프 주변에 유효한 프레임이 없습니다.',
      'error.drmOrCorsThumb': 'DRM 보호 또는 CORS 제한으로 썸네일을 캡처할 수 없습니다.',
    },

    'zh-CN': {
      'lang.label': '语言',
      'lang.auto': '自动（跟随浏览器）',

      'common.or': '或',

      'popup.subtitle': '在当前 ts 逐帧查看 YouTube 视频',
      'popup.status.checking': '检测中',
      'popup.status.waiting': '等待视频',
      'popup.status.open': '已打开',
      'popup.status.ready': '就绪',
      'popup.status.notYoutube': '非 YouTube',
      'popup.emptyBefore': '请在 ',
      'popup.emptyAfter': ' 打开视频以使用逐帧查看器。',
      'popup.videoSearching': '正在查找视频...',
      'popup.noVideo': '当前页面未检测到正在播放的视频',
      'popup.metric.timestamp': '时间戳 (ts)',
      'popup.metric.frame': '帧 #',
      'popup.metric.fps': 'FPS',
      'popup.openViewer': '在当前 ts 打开 Frame Viewer',
      'popup.closeViewer': '关闭 Frame Viewer',
      'popup.scanStrip': '抓取当前 ts 附近帧序列',
      'popup.opt.autoMaxQuality': '打开查看器时自动选择最高画质',
      'popup.opt.autoScan': '打开查看器时自动扫描帧序列 (±4f)',
      'popup.shortcuts.title': 'YouTube 快捷键',
      'popup.shortcuts.toggle': '在当前 ts 打开 / 关闭查看器',
      'popup.shortcuts.step1': '后退 / 前进 1 帧',
      'popup.shortcuts.step5': '后退 / 前进 5 帧',
      'popup.shortcuts.playPause': '播放 / 暂停',
      'popup.shortcuts.pinAnchor': '固定锚点 ts₀',
      'popup.shortcuts.jumpAnchor': '返回 ts₀',
      'popup.shortcuts.scan': '扫描帧序列',
      'popup.shortcuts.savePng': '保存 PNG',
      'popup.shortcuts.flipH': '水平翻转',
      'popup.shortcuts.flipV': '垂直翻转',
      'popup.shortcuts.zoom': '（视频内）以鼠标位置缩放',
      'popup.shortcuts.rotate': '（视频内）绕鼠标位置旋转',
      'popup.shortcuts.customize': '自定义浏览器快捷键',
      'popup.openYoutube': '打开 YouTube',
      'popup.waitingHint': '打开任意视频页面 (/watch, /shorts, /live) 即可开始逐帧查看。',
      'popup.state.paused': '已暂停',
      'popup.state.playing': '播放中',
      'popup.state.live': '直播',
      'popup.scanStripShort': '扫描帧序列',
      'popup.scanningStrip': '扫描中...',
      'popup.savePng': '保存 PNG',
      'popup.feedback.stripCaptured': '已抓取 ts 附近 {count} 帧',
      'popup.prefs.title': '快捷键与自动设置',
      'popup.shortcut.label': '打开 / 关闭快捷键',
      'popup.shortcut.recordTitle': '点击并按下新快捷键（按 Esc 取消）',
      'popup.shortcut.recording': '请按键...',
      'popup.shortcut.resetTitle': '恢复默认快捷键',
      'popup.shortcut.needModifier': '请至少按住 Ctrl、Alt (⌥) 或 Cmd (⌘) 加一个按键',

      'launcher.playerTitle': '在当前 ts 逐帧查看 ({shortcut})',
      'launcher.playerAria': 'Frame-by-Frame Viewer ({shortcut})',
      'launcher.belowTitle': '在当前 ts 打开 / 关闭逐帧查看器 ({shortcut})',
      'launcher.open': '在当前 ts 逐帧查看',
      'launcher.close': '关闭 Frame Viewer',
      'launcher.isOpen': '已打开',

      'viewer.brand': 'Frame Viewer',
      'viewer.tsChipTitle': '点击输入时间戳或 #帧号（例如：1:23.5 或 #2500）',
      'viewer.jumpPlaceholder': 'ts 或 #frame',
      'viewer.jumpGo': '跳转',
      'viewer.jumpCancel': '取消',
      'viewer.qualityTitle': '当前视频分辨率',
      'viewer.qualitySelectTitle': '选择视频分辨率',
      'viewer.qualityAuto': '自动',
      'viewer.fpsTitle': '选择 FPS 以精确步进帧',
      'viewer.fpsAuto': 'FPS: 自动',
      'viewer.fpsAutoWithVal': 'FPS: 自动 ({value})',
      'viewer.pinAnchor': '固定 ts₀',
      'viewer.pinAnchorTitle': '固定当前 ts₀ 锚点（A 键）',
      'viewer.jumpAnchor': '回 ts₀',
      'viewer.jumpAnchorTitle': '返回 ts₀ 锚点（R 键）',
      'viewer.clearAnchorTitle': '清除 ts₀ 锚点',
      'viewer.float': '悬浮',
      'viewer.dock': '停靠播放器下方',
      'viewer.floatTitle': '切换悬浮 / 停靠在播放器下方',
      'viewer.closeTitle': '关闭 Frame Viewer (Esc)',
      'viewer.stepBack10Title': '后退 10 帧',
      'viewer.stepBack5Title': '后退 5 帧 (Shift+←)',
      'viewer.stepBack1Title': '后退 1 帧 (← 或 ,)',
      'viewer.playPauseTitle': '播放 / 暂停 (Space)',
      'viewer.playBtn': '▶ 播放',
      'viewer.pauseBtn': '⏸ 暂停',
      'viewer.stepFwd1Title': '前进 1 帧 (→ 或 .)',
      'viewer.stepFwd5Title': '前进 5 帧 (Shift+→)',
      'viewer.stepFwd10Title': '前进 10 帧',
      'viewer.speedTitle': '播放速度 (0.1x – 2x / 4x Premium)',
      'viewer.speedDownTitle': '降低播放速度',
      'viewer.speedUpTitle': '提高播放速度',
      'viewer.zoomBtn': '放大镜',
      'viewer.zoomBtnTitle': '放大当前帧以查看细节',
      'viewer.flipHTitle': '水平翻转视频（H 键）',
      'viewer.flipVTitle': '垂直翻转视频（V 键）',
      'viewer.resetTransformTitle': '重置视频画面缩放/旋转/翻转',
      'viewer.savePngBtn': '保存 PNG',
      'viewer.savePngTitle': '将当前帧下载为 PNG（S 键）',
      'viewer.radiusTitle': 'ts 两侧各抓取的帧数',
      'viewer.scanBtn': '扫描帧序列',
      'viewer.scanBtnTitle': '抓取当前时间戳附近的帧序列（C 键）',
      'viewer.zoomInfoInit': '缩放 2x · 拖动平移',
      'viewer.zoomInfo': '缩放 {scale}x · 拖动查看细节（滚轮缩放）',
      'viewer.zoomCenter': '居中',
      'viewer.filmstripTitle': 'ts 附近帧序列',
      'viewer.filmstripScanning': '正在扫描 ts 附近的帧...',
      'viewer.filmstripProgress': '正在抓取第 {current}/{total} 帧 ({offset}f)...',
      'viewer.filmstripSummary': 'ts {origin} 附近的 {count} 帧 ({fps} fps)',
      'viewer.scanCancel': '取消扫描',
      'viewer.stripHide': '隐藏',
      'viewer.hint.step1': '±1 帧',
      'viewer.hint.step5': '±5 帧',
      'viewer.hint.videoZoom': '（视频上）：鼠标缩放',
      'viewer.hint.videoRotate': '（视频上）：旋转',
      'viewer.hint.pin': '固定 ts₀',
      'viewer.hint.jumpAnchor': '回 ts₀',
      'viewer.hint.scan': '扫描序列',
      'viewer.hint.savePng': '保存 PNG',
      'viewer.hint.close': '关闭',
      'viewer.hint.toggle': '打开 / 关闭',
      'viewer.shortcutsToggleTitle': '显示 / 隐藏快捷键说明',
      'viewer.dragTitle': '拖动以移动面板（双击居中）',

      'banner.invalidJump': '格式无效。请输入如 01:23.450 或 #2500。',
      'banner.savedPng': '已保存 {filename}',
      'banner.scanFailed': '无法扫描帧序列。',
      'banner.maxQualitySwitched': '正在切换至最高画质 ({quality})',
      'banner.qualityChanged': '已切换画质：{quality}',

      'transform.reset': '重置',
      'transform.pan': '平移',

      'error.videoNotReadyCapture': '视频尚未就绪，无法抓取画面。',
      'error.drmOrCorsPixel': '视频受 DRM 保护或受 CORS 限制，无法读取像素。',
      'error.videoNotFound': '未找到视频。',
      'error.videoNotReady': '视频尚未就绪。',
      'error.noValidFrames': '当前时间戳附近没有有效帧。',
      'error.drmOrCorsThumb': '视频受 DRM 保护或受 CORS 限制，无法生成缩略图。',
    },
  };

  function normalizeLanguageTag(tag) {
    if (typeof tag !== 'string') return null;
    const norm = tag.trim().toLowerCase().replace(/_/g, '-');
    if (!norm) return null;

    if (norm === 'vi' || norm.startsWith('vi-')) return 'vi';
    if (norm === 'en' || norm.startsWith('en-')) return 'en';
    if (norm === 'ja' || norm === 'jp' || norm.startsWith('ja-') || norm.startsWith('jp-')) {
      return 'ja';
    }
    if (norm === 'ko' || norm === 'kr' || norm.startsWith('ko-') || norm.startsWith('kr-')) {
      return 'ko';
    }
    if (norm === 'zh' || norm === 'cn' || norm.startsWith('zh-')) return 'zh-CN';

    return null;
  }

  function detectBrowserLanguage(env) {
    const candidates = [];

    if (env && typeof env === 'object') {
      if (env.uiLanguage) candidates.push(env.uiLanguage);
      if (Array.isArray(env.navigatorLanguages)) {
        candidates.push(...env.navigatorLanguages);
      }
      if (env.navigatorLanguage) candidates.push(env.navigatorLanguage);
    } else {
      try {
        if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
          candidates.push(chrome.i18n.getUILanguage());
        }
      } catch (_) {}

      if (typeof navigator !== 'undefined' && navigator) {
        if (Array.isArray(navigator.languages)) {
          candidates.push(...navigator.languages);
        }
        if (navigator.language) {
          candidates.push(navigator.language);
        }
      }
    }

    for (const candidate of candidates) {
      const matched = normalizeLanguageTag(candidate);
      if (matched) return matched;
    }

    return DEFAULT_FALLBACK;
  }

  function resolveLanguage(prefLang, env) {
    if (prefLang && prefLang !== 'auto') {
      const normalized = normalizeLanguageTag(prefLang);
      if (normalized) return normalized;
    }
    return detectBrowserLanguage(env);
  }

  function formatTemplate(template, vars) {
    if (!vars || typeof template !== 'string') return template;
    return template.replace(/\{(\w+)\}/g, (match, key) => {
      return Object.prototype.hasOwnProperty.call(vars, key) && vars[key] !== undefined
        ? String(vars[key])
        : match;
    });
  }

  function createI18n(initialPref = 'auto', env) {
    let languagePref = initialPref && typeof initialPref === 'string' ? initialPref : 'auto';
    let currentLanguage = resolveLanguage(languagePref, env);
    const listeners = new Set();

    function notify() {
      listeners.forEach((cb) => {
        try {
          cb(currentLanguage, languagePref);
        } catch (_) {}
      });
    }

    function setLanguagePref(nextPref) {
      const sanitized =
        nextPref && nextPref !== 'auto' && normalizeLanguageTag(nextPref)
          ? normalizeLanguageTag(nextPref)
          : 'auto';
      const resolved = resolveLanguage(sanitized, env);
      const changed = sanitized !== languagePref || resolved !== currentLanguage;
      languagePref = sanitized;
      currentLanguage = resolved;
      if (changed) notify();
      return currentLanguage;
    }

    function t(key, vars) {
      const table = MESSAGES[currentLanguage] || MESSAGES[DEFAULT_FALLBACK];
      const fallbackTable = MESSAGES[DEFAULT_FALLBACK];
      const raw =
        (table && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null) ??
        (fallbackTable && Object.prototype.hasOwnProperty.call(fallbackTable, key)
          ? fallbackTable[key]
          : null) ??
        key;
      return formatTemplate(raw, vars);
    }

    function applyToDom(rootEl) {
      if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;

      rootEl.querySelectorAll('[data-i18n]').forEach((el) => {
        el.textContent = t(el.getAttribute('data-i18n'));
      });
      rootEl.querySelectorAll('[data-i18n-title]').forEach((el) => {
        el.title = t(el.getAttribute('data-i18n-title'));
      });
      rootEl.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
      });
      rootEl.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
        el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
      });
    }

    function onChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    }

    function getLanguageOptions() {
      return LANGUAGE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.value === 'auto' ? t('lang.auto') : opt.nativeLabel,
      }));
    }

    return {
      t,
      applyToDom,
      setLanguagePref,
      getLanguagePref: () => languagePref,
      getLanguage: () => currentLanguage,
      getLanguageOptions,
      onChange,
    };
  }

  const defaultInstance = createI18n('auto');

  return {
    SUPPORTED_LANGUAGES,
    DEFAULT_FALLBACK,
    LANGUAGE_OPTIONS,
    MESSAGES,
    normalizeLanguageTag,
    detectBrowserLanguage,
    resolveLanguage,
    createI18n,
    t: defaultInstance.t,
    applyToDom: defaultInstance.applyToDom,
    setLanguagePref: defaultInstance.setLanguagePref,
    getLanguagePref: defaultInstance.getLanguagePref,
    getLanguage: defaultInstance.getLanguage,
    getLanguageOptions: defaultInstance.getLanguageOptions,
    onChange: defaultInstance.onChange,
  };
});
