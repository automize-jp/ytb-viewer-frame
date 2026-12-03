# YouTube Frame-by-Frame Viewer

[English](README_en.md) · [Tiếng Việt](README_vi.md) · [日本語](README_ja.md) · **简体中文** · [한국어](README_kr.md)

[![YouTube Frame-by-Frame Viewer — promotional banner](../store-assets/promo-marquee.png)](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)

在 Chrome 中逐帧查看和分析 YouTube 视频。在当前播放时间点暂停，对比相邻帧、放大细节，并直接在播放器中导出单帧图像。

**[从 Chrome 网上应用店安装](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)**

## 主要功能

- **逐帧移动：** 向前或向后移动 1、5 或 10 帧，使用 `requestVideoFrameCallback` 辅助确认已解码的帧。
- **FPS 检测：** 支持自动检测帧率，也可根据需要手动设置。
- **帧缩略图序列（Filmstrip）：** 扫描当前时间点附近的 ±4、±6 或 ±10 帧，点击缩略图即可跳转。
- **时间戳分析：** 固定参考时间点（ts₀），比较帧数和毫秒偏移，并跳转到指定时间戳（`01:23.450`）或帧编号（`#2500`）。
- **缩放、旋转与翻转：** 使用放大镜（1×、2×、4×、8× 预设）查看细节、拖动平移、以鼠标光标为中心缩放和旋转视频，或按当前画面方向进行水平/垂直翻转。
- **PNG 导出：** 将当前显示的帧保存到本地。
- **播放器控制：** 支持停靠和浮动模式、全屏显示、播放速度及画质选择，并记住查看器的开关状态。
- **可自定义快捷键及多语言界面：** 英语、越南语、日语、简体中文和韩语。

## 功能演示

### 1. 逐帧播放控制

在当前播放时间点暂停，通过停靠工具栏向前或向后移动 1、5 或 10 帧。无需离开 YouTube 即可调整 FPS、播放速度和画质。

![逐帧播放控制](../store-assets/screenshots/01-frame-viewer.png)

### 2. 帧缩略图序列预览

选择扫描范围（±4、±6 或 ±10 帧），然后点击 Scan Strip。比较相邻帧的缩略图，点击即可直接跳转至对应帧。

![帧缩略图序列预览](../store-assets/screenshots/02-filmstrip.png)

### 3. 视频缩放、旋转与翻转

使用 Shift + 鼠标滚轮以光标为中心缩放，使用 Shift + Alt + 鼠标滚轮旋转。拖动已放大的视频进行平移，通过查看器工具栏按钮（或 `H` / `V` 键）切换水平/垂直翻转，或使用放大镜查看细节。

![视频缩放与旋转](../store-assets/screenshots/03-zoom-rotate.png)

### 4. 时间戳与帧分析

固定参考时间点（ts₀），逐帧移动以比较帧数和毫秒偏移。点击时间戳显示区域可跳转至指定时间或帧编号，使用 Save PNG 导出当前帧。

![时间戳与帧分析](../store-assets/screenshots/04-frame-analysis.png)

### 5. 设置与快捷键

打开扩展程序弹窗，配置查看器、修改开关快捷键、选择界面语言，并查看可用的键盘快捷键。

![设置与快捷键](../store-assets/screenshots/05-settings.png)

## 快速开始

1. 从 Chrome 网上应用店安装扩展程序。
2. 打开一个 YouTube 视频。
3. 点击 Frame Viewer 按钮，或按 `Alt + Shift + F`（macOS 为 `Option + Shift + F`），在当前时间点打开查看器。
4. 使用控制按钮或键盘快捷键分析视频。

## 键盘快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Alt + Shift + F` / `Option + Shift + F` (macOS) | 打开 / 关闭查看器（可自定义） |
| `←` / `→` / `,` / `.` | 后退 / 前进 1 帧 |
| `Shift + ←` / `Shift + →` | 后退 / 前进 5 帧 |
| `Space` | 播放 / 暂停 |
| `A` / `R` | 固定 ts₀ / 返回 ts₀ |
| `C` / `S` | 扫描帧序列 / 保存 PNG |
| `H` / `V` | 水平翻转 / 垂直翻转视频 |
| `Shift + Wheel` | 以光标为中心缩放 |
| `Shift + Alt + Wheel` | 以光标为中心旋转 |
| `Esc` | 关闭查看器 |

## 开发

在本地加载源代码：

1. 克隆或下载此仓库。
2. 打开 `chrome://extensions/`，启用**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择 `extension/` 目录。

运行自动化测试：

```bash
npm test
```

## 隐私和限制

扩展程序在浏览器内处理视频帧，导出的 PNG 保存在本地设备。帧定位精度和可访问性取决于视频、浏览器及 YouTube 播放器；受 DRM 保护或其他限制的内容可能无法访问。本扩展由 Automize 独立开发，与 Google 或 YouTube 无关联，也未获得其官方认可。使用导出的帧时，请遵守版权及适用条款。
