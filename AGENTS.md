# volvelle 專案規則

此為獨立的 GitHub Pages Web App（圓盤滑尺換算盤）。先讀全域指示指定的共用庫 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文溝通。

- 每次施工先從共用庫執行 `node tools/audit.mjs changes volvelle`，核對收件匣與交接，依序閱讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 狀態。
- App 交付內容修改後先核對 `origin/main`，首次預覽前執行 `node tools/prepare-preview.mjs`，跑 `node --test tools/verify.mjs` 與 `webapp-kit` 的 `stability-lint.mjs` / `stability-smoke.mjs`。
- 發布時沿用已預覽版號 `v001`（頁首顯示 `v001 · Beta`），同步 `webApps` 一律優先走投遞箱 `directory-queue.mjs` 或 `publish-app.mjs volvelle --publish --queue`。

## 本專案特有需求

- **Beta 發表期標記**：`version.js` 嚴守 `const RELEASE = 'v001';` 格式（供 SW 與發布工具解析），頁首 `#version` 顯示 `v001 · Beta`，`by TaiOne` 同列純文字不可點擊（R042）。
- **離線與隱私底線**：旅行匯率為手動離線基準，嚴禁新增任何即時匯率抓取 API 或外部執行期 CDN。
- **分享歸類（R053）**：定位為個人即時實體化工具，分享按鈕置於「？」說明頁頂端，不佔用主畫面空間。
- **無聲音訊禁止**：Web Audio 僅限旋轉跨越刻度與卡榫開關時的單次短暫脈衝點擊音，背景切換立即 `suspend()`，絕不使用循環靜音防休眠。
- **盤面幾何穩定性**：所有讀數皆使用 `tabular-nums` 與固定高度，旋轉與切換盤面不可造成任何版面抖動；`temp` 盤保留 `30°` 底部黃銅止擋缺口防止 `260°C` 與 `−40°C` 誤接。
- **R042 離線驗證例外**：`offline.html` 保留底部唯一的 `R042` 使用者主動點擊外連 `https://peterkuo.github.io/webApps/`，`tools/verify.mjs` 僅放行此精確字串，仍阻擋其餘所有 `href=`/`src=` 與統計代碼。
