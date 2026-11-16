# 內容待確認清單

所有文字都在 `src/content/portfolio.json`，每一句都是 `{ "zh": "…", "en": "…" }`。直接在對話裡回答下面的問題也可以，我再幫你填進去。

文字語氣：正式、精簡的書面語，像履歷或面試自我介紹。不用強調詞、標語式短句或閒聊式的感想。

## 一、還沒完成的地方

| 位置 | 欄位 | 說明 |
|---|---|---|
| 每一間店的作品區 | `src/content/media/<經歷代號>/` | 現在顯示「架構圖與照片整理中」。規格在 [media-spec.md](media-spec.md)，交給各 repo 的 session 產生，放進資料夾就會出現。st6 沒有公開 repo 和飛行影片，放架構圖和平台描述。 |
| 聯絡資訊 | `contact.github` | 選填，空著就不顯示。 |
| 英文版 | 全部 | 見第四節。 |

## 二、已確認的事實（2026-11-16）

10 段經歷都已逐段確認，沒有草稿標記了。

- **st1 XV 自駕電動車**：2022 年大四下學期，研究助理。工作內容是光達底座（Inventor 出圖）、拆解 CAN bus 訊號、實車戶外繞行實驗；也由他負責與捷能動力溝通馬達問題。
- **st7 捷能動力**：機構實習生，2022.02 – 2022.06，與 st1 同時進行。工作內容是電動機車散熱水箱支架（出圖、聯絡製造商），並參與電動汽車馬達改裝與馬達散熱優化。
- **st2 鴻華先進 AUTOSAR AP**：
  - 2022.05 – 2022.10；以實習生加入，6 月畢業後轉正，職稱軟體工程師。
  - 拆解 EM 原始碼並客製化；以 vsomeip 與 Cyclone DDS 建立 COM wrapper；CI/CD 依 V 模型建立。
  - 帶領 2 位實習生；擔任與臺北大學產學合作（AUTOSAR AP Cython wrapper）的主要 mentor，但不是促成者。
  - 沒有寫 ISO 26262。
- **st3 鴻華先進充電握手**：2022.11 – 2023.02。實作 GB/T 與 IEC 62196 充電樁握手，以及 VCU 上下電流程。
- **st4 BAMS 飛行控制**：
  - 職稱飛控工程師，是公司第一位飛控工程師，飛控團隊由他建立，目前 3 人。
  - 擔任 SBIR 補助案的工程負責人。
  - 多旋翼與 VTOL 機體是獨立製作。
  - 不寫飛行數字（20°、±1°）。
- **st5 BAMS 感測融合與避障**：
  - 2025 年開始，帶領團隊完成。
  - 融合 9 軸 IMU、氣壓計、光流、GPS，以及外部 VIO 與 vSLAM；VIO 用 D455。
  - 避障從 2D 光達進階到 3D 光達，視覺避障開發中。
- **st6 AAM／ACM 平台**：
  - 透過 Cyclone DDS 通訊，HSI 模組作為與韌體溝通的虛擬層。
  - App Store、OTA、智慧鑰匙都已建立，端到端流程整合中。
  - 已實機飛行；依 ISO 26262 的 V 模型開發。
- **st8 地面站與數據鏈**：
  - 數據鏈是 Wi-Fi 模組搭配 wfb-ng；地面站基於 QGC 客製化。
  - 機上視覺用 Global Shutter Pi Camera 與 D455。
  - 跟隨模式用 CSRT（比較四種追蹤器後選定）；語音指令和跟隨模式都已試飛。
  - 和 AAM／ACM 搭配，是同一套無人機系統。
- **st9 自動調參 Dongle**：
  - 硬體是 ESP32-S3，透過 USB-C 以 UART 連接飛控；手機 App 走藍牙，支援 OTA。
  - 調參流程五個步驟；數位分身含 Jxx、Jyy、Jzz。
  - PX4 已測試，ArduPilot 與 Betaflight 開發中。
- **st10 協作平台**：
  - BAMS 先後用過 Slack 和 Monday.com，效果不佳，因此自行開發 BAMS Desk 與 BAMS Lab。
  - 2026 年 4 月起有 10 人使用；他是唯一的開發者與維運者。
  - 技術：Electron（Windows、macOS）、React Native＋Expo（Android）、Node.js＋Express、SQLite，部署在公司內部伺服器並透過 Cloudflare Tunnel 對外連線。
  - AI 助理可用 Ollama，或匯入雲端 API 金鑰。
- **Maker 興趣**：留在第一章，故事從大三實作課開始。

## 三、我改過的地方

- **拿掉「交換書」的比喻**（2026-11-16 定案）：每段經歷改成「我做了什麼」（`did`、`didDetail`）和「我學到什麼」（`learned`、`learnedDetail`），重點標題不加《》。
- **標語**：「選擇一項我的興趣，一起跟上我的旅途。」
- **章節與店的摘要**：依確認過的內容重寫，拿掉 st2、st3 原本「在 ISO 26262／功能安全下開發」的說法。
- **自動調參模擬**：五個步驟的名稱和說明改成跟 st9 一致的用詞。

## 四、英文版

英文已經整體順過一次（2026-11-16），統一成履歷式的專業語氣，例如動詞開頭的一句話描述，以及統一的用詞（Thrust-Vectoring、coordinated with）。以下是幾個比較主觀的選擇：

- **職稱**：System Integration & Control Systems Engineer。
- **章節名**：濫觴 Origins／成長 Growth／整合 Integration／現在 Now。
- **店名**：電動車與自駕 EVs & Autonomy／車用軟體架構 Automotive Software／飛行控制 Flight Control／無人機平台 Drone Platform／團隊協作工具 Team Tools。後兩個英文店名縮短過，招牌才放得下。
- **重點標題**：英文不加引號，例如 Thinking in Systems。
- **網站名**：Po-Yen Hung's Bookstreet。
