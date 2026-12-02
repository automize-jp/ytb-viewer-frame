# YouTube Frame-by-Frame Viewer

[English](README_en.md) · [Tiếng Việt](README_vi.md) · [日本語](README_ja.md) · [简体中文](README_cn.md) · **한국어**

[![YouTube Frame-by-Frame Viewer — promotional banner](../store-assets/promo-marquee.png)](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)

Chrome에서 YouTube 동영상을 프레임 단위로 확인하고 분석하세요. 현재 재생 위치에서 일시 정지하고, 인접 프레임을 비교하며, 세부 내용을 확대하고 플레이어를 벗어나지 않고 프레임을 내보낼 수 있습니다.

**[Chrome 웹 스토어에서 설치](https://chromewebstore.google.com/detail/fhdmkniapgpocdefefieocgmicihmjkc)**

## 주요 기능

- **프레임 이동:** 1, 5, 10프레임 단위로 앞뒤로 이동하고 `requestVideoFrameCallback`을 사용해 디코딩된 프레임 확인을 보조합니다.
- **FPS 감지:** 프레임 레이트를 자동으로 감지하며 필요시 수동으로 설정할 수 있습니다.
- **필름스트립:** 현재 재생 위치 주변의 ±4, ±6 또는 ±10프레임을 스캔하고 썸네일을 클릭하여 해당 프레임으로 이동합니다.
- **타임스탬프 분석:** 기준 위치(ts₀)를 고정하고 프레임 수 및 밀리초 차이를 비교하며, 타임스탬프(`01:23.450`) 또는 프레임 번호(`#2500`)로 이동합니다.
- **확대 및 회전:** 확대 도구(1×, 2×, 4×, 8× 프리셋)로 세부 내용을 확인하고 드래그로 이동하거나 커서를 중심으로 동영상을 확대·회전합니다.
- **PNG 내보내기:** 현재 표시 중인 프레임을 기기에 저장합니다.
- **플레이어 제어:** 고정형 또는 플로팅 뷰어, 전체 화면 지원, 재생 속도 및 화질 선택, 뷰어의 열림 상태 기억 기능을 제공합니다.
- **사용자 지정 단축키 및 다국어 인터페이스:** 영어, 베트남어, 일본어, 중국어 간체, 한국어.

## 시작하기

1. Chrome 웹 스토어에서 확장 프로그램을 설치합니다.
2. YouTube 동영상을 엽니다.
3. Frame Viewer 버튼을 클릭하거나 `Alt + Shift + F`(macOS에서는 `Option + Shift + F`)를 눌러 현재 재생 위치에서 뷰어를 엽니다.
4. 조작 버튼 또는 키보드 단축키로 동영상을 분석합니다.

## 키보드 단축키

| 단축키 | 기능 |
| --- | --- |
| `Alt + Shift + F` / `Option + Shift + F` (macOS) | 뷰어 열기 / 닫기 (변경 가능) |
| `←` / `→` / `,` / `.` | 1프레임 뒤로 / 앞으로 이동 |
| `Shift + ←` / `Shift + →` | 5프레임 뒤로 / 앞으로 이동 |
| `Space` | 재생 / 일시 정지 |
| `A` / `R` | ts₀ 고정 / ts₀로 돌아가기 |
| `C` / `S` | 필름스트립 스캔 / PNG 저장 |
| `Shift + Wheel` | 커서를 중심으로 확대·축소 |
| `Shift + Alt + Wheel` | 커서를 중심으로 회전 |
| `Esc` | 뷰어 닫기 |

## 개발

로컬 소스 코드를 로드하려면:

1. 이 저장소를 복제하거나 다운로드합니다.
2. `chrome://extensions/`를 열고 **개발자 모드**를 활성화합니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 선택하고 `extension/` 디렉터리를 지정합니다.

자동화 테스트 실행:

```bash
npm test
```

## 개인정보 보호 및 제한 사항

확장 프로그램은 브라우저에서 동영상 프레임을 처리하며, 내보낸 PNG는 기기에 저장됩니다. 프레임의 정확도와 접근 가능 여부는 동영상, 브라우저 및 YouTube 플레이어에 따라 달라집니다. DRM으로 보호되거나 제한된 콘텐츠에는 접근할 수 없을 수 있습니다. 이 확장 프로그램은 Automize가 독립적으로 제공하며 Google 또는 YouTube와 제휴 관계가 없고 공식 인증을 받지 않았습니다. 내보낸 프레임을 사용할 때 저작권과 적용되는 약관을 준수하세요.
