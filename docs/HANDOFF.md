# volvelle 接手紀錄

## 目標與使用情境

**圓盤滑尺換算盤（Volvelle）** 是一支模仿厚磅卡紙與古銅鉚釘工藝的同心圓盤滑尺 Web App，無須跳出鍵盤，以單手拇指拖曳外圈與內圈對準 12 點鐘朱紅游標即可完成日常換算。內建「旅行匯率（完全離線手動基準）、各國鞋碼、衣碼（上衣／腰圍）、攝氏華氏（含瓦斯刻度）、烘焙杯克（12 種食材密度）」五種盤面。

## 使用者已確認的偏好、專案例外及原因

- 2026-12-25：使用者一次性授權設計規格拍板、直接開工實作、自動化驗收、`offline.html`、獨立 Git 與公開倉 `peterkuo/volvelle`（`v001 · Beta`）、透過 `directory-queue.mjs` 排入公開目錄及標準收尾。
- **Beta 標記**：`version.js` 維持 `const RELEASE = 'v002';`，頁首顯示 `v002 · Beta by TaiOne`（純文字不可點擊，符合 R042）。
- **R053 分享歸類**：純個人即時換算工具，將分享按鈕放在「？」說明頁頂端（複製 `#dial=...` 分享連結並附 fallback 文字欄），維持主畫面 80/20 極簡。
- **R042 離線檔**：保留底部單一 `https://peterkuo.github.io/webApps/` 外連（僅使用者點擊時才開啟，零預載），`tools/verify.mjs` 僅放行此精確字串。
- **主要裝置**：全裝置工具，行動裝置單手拇指優先，桌面滑鼠滾輪／拖曳／鍵盤（`←`/`→`/`Shift`/`L`/`1–5`/`?`/`Esc`/`Ctrl/⌘+S`）完整支援。
- **Siri 捷徑／多份安裝**：純輕量工具暫不提供 Siri `.shortcut`；若使用者想為不同國家旅行各裝一份匯率，iOS Safari 可多次加入主畫面各自保存。

## 檔案分工、資料保存、版本與快取機制

- `dials.js`：五種盤面資料表、對數／線性滑尺數學、分數格式化、分享 hash 驗證（純函式，支援 Node 測試）。
- `app.js`：動態 SVG 刻度、慣性阻尼拖曳、Web Audio 卡榫單次輕音、對話框、`localStorage`（`schemaVersion: 1`，全包 `try/catch`）與全域錯誤逃生橫幅。
- `locales.js`：18 語系（`en`、`zh-TW` 完整精譯，其餘 16 語系齊備無缺鍵，支援 `ar` RTL）。
- `style.css`：無印厚磅卡紙與古銅配色 tokens、`tabular-nums` 防抖動、直向／橫向／桌機自適應、安全區 `--top-gap`。
- `sw.js` / `site.js` / `download.js` / `versions.js`：瀏覽器自動查版與安裝版手動更新快取隔離、GoatCounter 正式站固定路徑計數、離線單檔下載、按需歷史版本。

## 單檔離線版產生與驗收、授權和素材來源

- 由 `node tools/offline.mjs` 產生 `offline.html`，內含完整 `LICENSE` 與 `dials.js`/`locales.js`/`app.js`，移除統計與更新按鈕。
- 圖示由 `tools/icons.mjs` 繪製，詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態

- 2026-12-25：新建自最新 `webapp-kit/template`，對齊 `TASTE.md`、R034（重點粗體）、R042（`by TaiOne` + 說明底部目錄連結）、R053（個人工具分享放「？」頂端）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態

- Local 測試清單（`catalog.local`）：已登記（`圓盤滑尺換算盤`），待發布後再刷新確認正式連結。
- GitHub 公開目錄（`webApps`）：將透過投遞箱 `directory-queue.mjs` 排入，待發布完成後更新狀態。

## 本機預覽、測試、建置及發布指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 目標：`peterkuo/volvelle`（public，`main` 根目錄部署 Pages）
- 正式網址：`https://peterkuo.github.io/volvelle/`
- 發布狀態：待 `gh-throttle` 冷卻解除後執行建倉與推送。

## 已測項目與結果、實機待測項目

- **v002 修繕紀錄（2026-12-26，依 `docs/REVIEW.md`）**：
  - 修復關鍵 Bug：`Bake` 解鎖調整自訂密度後重新鎖定保留當前密度（不再彈回預設）；`openFxDialog()` 套用 `FX_PRESETS.outerScale`；`computeRatio()` 改用連續角度差修復跨越 `1 ↔ 10` 邊界 10 倍跳變；`prefCupSize` (`237 ml` / `240 ml`) 同步換算克數與盤面角度；鍵盤 `1`–`5` 共用 `switchDial()` 補齊 `stopAnim()`；`Temp` 偏移同步納入 Kelvin 與瓦斯刻度；`Shoe` / `Cloth` 鎖定已對齊時點重設回到預設尺碼；`Cloth Tops` 讀數卡 `#innerLabel`/`#innerValue` 對齊 `EU`。
  - 主頁降噪與 R098：`#lockBtn` 降調為低調描邊狀態膠囊、將 `--accent` 焦點讓給高頻行動鈕（如 `#editRateBtn`）；將音效開關移入「？」的 `.prefs-box`（`#prefSound`）；移除 `FX` / `Bake` 讀數卡對數尾數 `(inM)`；`#gestureHint` 首次拖曳後自動淡出；`#toast` 改為 `popover="manual"` Top Layer 顯示。
  - 零鍵盤互動與完整分享：支援輕點盤面刻度平滑轉至 12 點鐘；`Bake` 放大分數提示字級至 `10` 並新增 `¼ · ⅓ · ½ · 1 · 2` 杯快捷鈕；`buildShareHash()` / `parseShareHash()` 補全 `FX` 金額、`Bake` 杯數／自訂密度與 `Cloth` 尺碼。
  - 自動化驗證全過：`node tools/offline.mjs` 重建離線檔、`node --test tools/verify.mjs` 20/20 PASS、`stability-lint.mjs volvelle` 0 error / 0 warn、`stability-smoke.mjs volvelle` 5/5 gates PASS。
- 自動化驗證全過（2026-12-25）：
  - `node --test tools/verify.mjs`：20/20 PASS（含滑尺對數不變量、溫標精確度、分數格式、鞋碼單調性、分享 hash 驗證、離線檔零外連與 R042 放行、18 語系完整度、SW 預快取一致性）。
  - `node tools/stability-lint.mjs volvelle`：0 error(s), 0 warn(s)。
  - `node tools/stability-smoke.mjs volvelle`：5/5 gates PASS。
  - 無頭 Edge E2E（`1280×800`、`390×844`、`844×390`）：拖曳旋轉慣性、FX 預設套用、重載保留、5 大盤面切換、奶油 1 杯＝227 g、100°C＝212°F、`R034` 粗體、`R042` 連結、`R053` 分享鈕、`de` 與 `ar` RTL、`file://offline.html` 全過，0 console.error / 0 pageerror / 0 水平溢位，並完成視覺截圖複核。
- 待實機確認：iPhone Safari / 主畫面頂端安全區清晰度、震動與音訊手感、真實單手拇指拖曳舒適度。

## 已知限制與下一步

- 匯率基準完全離線手動編輯，不提供即時網路報價。
- 鞋碼與衣碼依一般標準整理，部分品牌版型可能略有差異。
- 下一步（未來轉正時）：補齊其餘 16 語系母語級精譯、實機驗證後視需求移除 `Beta` 標記。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
