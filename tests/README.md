# Browser acceptance

The reader-ux suite verifies responsive library controls, keyboard focus, search, folder labels, paste validation, and chapter navigation. The reimport suite verifies batch cancellation, unchanged inputs, image-only conflicts, duplicate paths and confirmed replacement. Chromium also closes the persistent browser and restarts offline with the application server stopped.

## File and directory drops

`drop-import.mjs` compares native Chromium drops with the file picker. It retains
real filesystem-backed File objects while making the unnecessary Entry.file
layer fail for plain-file drops. The native drop must still import, with zero
Entry.file calls. Multi-file drops and a real nested directory verify that image
paths are retained. Focused module cases cover event-time snapshots, missing
entry APIs, multiple directory batches, entry-only fallback, read failures and
the existing directory entry limit. This is not a new full offline/library run.

## Accessibility

`accessibility.mjs` checks native keyboard navigation, mobile modal focus,
dialog return focus, shortcut opt-out persistence, readable task names, code
scrolling, light/dark contrast, forced colors, 320px reflow, reduced-motion font
changes and paragraph preservation through portrait/landscape resizing. It uses
the same .035 paragraph-fraction tolerance as existing reading tests. No backing
library format or rendering engine is changed. The local axe audit engine is not
shipped or added as a dependency. See `ACCESSIBILITY.md` for scope and limitations.

## Product library acceptance

`product-library.mjs` covers first-use guidance, actual content sizes, atomic
rename, incoming Markdown links, safe rejection of duplicate/unsafe names,
storage rollback, downloaded backups, allowlisted diagnostics, confirmed delete,
shared images, narrow-screen keyboard operation and whole-browser native offline
restart. Same-document tabs retain independent paragraphs and renamed legacy URL
bookmarks are validated by document revision. Paragraph/fraction precision is
unchanged. `library-management.mjs` supplies focused module and binary-codec checks.

`product-conflict.mjs` verifies that another tab's structural edit does not erase
an unsaved import or replay an obsolete document. The pending content stays
visible and exportable; after closing it, the committed library contains only the
new version. Fault injection is isolated to the failing tab's native IDB writes.

On Windows Firefox, automation's scrollIntoView around the sticky sidebar moved
the reader before the support button was clicked. A minimal native-mouse
comparison preserved the paragraph. The suite therefore scrolls only the sidebar,
verifies the painted target and uses native mouse input for that button. It also
checks paragraphs after each dialog/backup action and activates tabs for visible
layout observations; it never scrolls back to manufacture a passing restore.
Image assertions wait for real decoding and still require the original dimensions.

Windows WebKit could not register a worker in both pristine 1.7.10 and this
candidate, with and without folder input. Local runs do not replace this check
with a fake reader or HTTP error; complete offline coverage uses the pinned Linux
WebKit job. Safari/iOS and native Firefox/WebKit browser-shell session restore
remain outside that engine-level evidence.



The local HTTP harness retries OS-assigned ports restricted by the Fetch port-blocking table. An identical Firefox HTML fixture failed on port 2049 and loaded on 2050; this is test infrastructure, and browser security preferences remain unchanged.



`multitab-progress.mjs` provides 12 checks per selected engine: four concurrent reading tabs with image, diagram, formula and mixed documents, oldest-first / oldest-last / simultaneous closure, then full native offline browser restart. Distinct media contents, paragraphs and within-paragraph fractions are verified for all four files. The simultaneous case keeps real IndexedDB writes queued with an empty same-origin popup that holds a readwrite transaction using GET requests only; it never changes records or provides replacement reader HTML. All reading pages close before the browser closes the gate. This makes the previously observed shutdown race deterministic without timing-only retries. Firefox offline recovery installs no request routes. Recovery reopens each actual tab URL and checks its automatically selected file, with no library-file clicks after restart. All four simultaneous saves must be pending.



`tab-selection.mjs` adds eight checks per engine: encoded local filenames, independent offline reload, duplicate URLs, full browser restart, native skip-link navigation, malformed/missing fragment fallback and clearing invalidation. It uses actual tab URLs and real storage, with no application-storage injection. Playwright recreates the retained URLs to cover Firefox/WebKit; native Chromium session restoration is additionally exercised locally against a stopped server, and on the production URL with a non-listening proxy and native offline enabled at launch. No application-state script runs on restored pages.



`checkpoint-storage.mjs` adds five native IndexedDB module checks per engine: independent checkpoints, malformed/stale optional rows falling back to valid committed data, failed replacement retaining checkpoints, successful replacement invalidating the prior generation, and clearing only the library scope. Corrupt rows are deliberate test fixtures in this module suite; the four-tab acceptance suite never writes application records.



`media-switch.mjs` runs when media/progress changes select it: 12 checks per engine, with image/diagram/formula/mixed A/B documents. It holds actual runtime requests while switching, repeats rapid A→B→A→B followed by real user scrolling, and releases old loads after a keyboard switch. The diagram direct-switch uses an actual imported Markdown cross-document link. Diagram/formula switches wait until queued saves finish while restoration remains pending, so a force-close cannot mask a bad old-document position. Desktop wheel/keyboard checks use desktop contexts. Only the Chromium mixed-media direct switch enables a narrow viewport and native simulated touchscreen input, including reopening the sidebar. Touch emulation is not applied globally to desktop wheel cases. Failure diagnostics retain the actual wheel target and the paragraph before closing. An observer reads the application checkpoint at the first real shutdown event (beforeunload, pagehide or hidden visibilitychange) and stores that observation under a separate QA key, then asserts it after the full offline browser restart. It never calls the app’s save handler or writes its checkpoint, document or position records. This avoids depending on console-message delivery from a disposed page. The direct-switch cases force-close the entire context without relying on unload, and the other cases close the reader through normal unload before the process. Every case closes the full persistent browser and restarts with native `context.setOffline(true)` before navigation. It verifies each document’s own image pixels, diagram label, formula, paragraph and internal fraction. On Firefox, offline contexts intentionally omit request routing because routing prevents worker navigation in this combination. The server/proxy and URL hooks are QA-only; saved document and image bytes are unmodified. Deployed-site runs use `INKREAD_TEST_SITE`; local runs can select pristine output with `INKREAD_TEST_DIST`.



`reading-controls.mjs` 也須覆蓋只改頁首高度、在 ResizeObserver 之前立即保存，檢查點的區塊與畫面段落必須相符，並驗證完整離線重開。一般捲動不可逐段量測；合併恢復的既有精度門檻不變。



`library.mjs` 的模擬配額失敗／立即關閉案例，需比對原章節在視窗內的 offset，維持 8px 精度；保存或錯誤狀態列換行可令整頁 scrollY 改變而文字位置相同。不要用整頁絕對捲動值替代閱讀位置。



`merge.mjs` 記錄預期位置前先等待本機圖片解碼與版面穩定，避免預期值仍受100px圖片的未完成載入影響。`reading-controls.mjs` 另外在觀察器執行前直接改文章內部高度，檢查實際段落的同步保存及離線重開；此項確實驗證未穩定版面的資料正確性，合併恢復仍維持8px精度。



`reading-controls.mjs` 以原生鍵盤／滑鼠按鈕測試手動13–22字級、反覆變化、真實捲動後重新保存、書末與完整離線重啟；調整後不重新捲回目標。Chromium 原生瀏覽器縮放另外透過一次性無額外權限 helper 的 chrome.tabs.setZoom，核對80/125/150/200/100%、內寬及DPR，含150%倍率保留及混合字級後離線重開。使用 Playwright bundled Chromium channel，需先 `npx playwright-core install chromium`；不以CSS zoom或viewport模擬代替。Firefox/WebKit只執行手動字級案例，原生縮放未驗證。完整及相容性CI皆必跑新測試。



`font-progress.mjs` 另驗證視窗寬高、手機 viewport 直橫向、快速縮放、離開檢查點及不同尺寸離線重開；比對實際段落與段內位置，並覆蓋書末。備份測試須往返可選 block 定位，舊欄位缺省與非法值必須分別接受及拒絕。



`tests/font-progress.mjs` 驗證 16→18 後的實際段落與段內位置，不以捲動像素或整章百分比替代；覆蓋舊格式、其他未開啟文件、完整離線重啟與手動字級。完整及相容性測試皆必須執行；備份的可選原字級欄位需保留並驗證範圍。



The legacy-font fixture also removes per-document shutdown keys generated by the current reader. Older releases never created these records; leaving them in the fixture could hide a broken old-schema migration. All original paragraph/fraction assertions remain unchanged.



`tests/verify.mjs` 另驗證 1.7.3 字級遷移：以舊版 localStorage 的 16 升到 18、其他 13–22 字級保留、新版手動選回 16 後重開保留。初始化不建立手動選擇紀錄；無效手動資料不覆蓋可用偏好。



Current test selection and PR/main reuse follow [TESTING.md](../TESTING.md).
Historical mandatory-suite statements below describe coverage when a suite is
selected, rather than requiring every suite on every change.
`npm test` and `npm run test:compat` remain explicit full-run commands; the default
Pages workflow executes only suites selected by `scripts/test-plan.mjs`.

## Focused compatibility jobs



```sh

npm ci

npx playwright-core install --with-deps firefox webkit

npm run build

INKREAD_BROWSER=firefox npm run test:compat

INKREAD_BROWSER=webkit npm run test:compat

```



These commands reuse `backup.mjs` and `merge.mjs`, their original fixtures, UI

interactions, rollback injection, progress assertions and backup codec. There is

no new runner/framework. `INKREAD_BROWSER` defaults to Chromium and rejects typos.

The focused library and progress suites run in the Firefox/WebKit matrix; they do not repeat

the general rendering, security, lazy-loading or cache-repair suites.



`pages.yml` calls the local `compatibility.yml` only when the plan selects
browser tests. Its matrix includes only the required engines and suites, using
the pinned Playwright image and non-root user. `npm run test:ci` checks the actual
selection, reuse and fail-closed workflow gates, including cancellation, skipped
required tests, source mismatch, untrusted runs and invalid suite names. The
`validated` job is required before main can deploy its own current-run artifact.
PRs never receive Pages write permissions. Browser failure reports are retained
for seven days. Repository branch protection is managed separately.

| Risk | Executed assertions |

| --- | --- |

| Format 1 | Download through the UI, inspect manifest version, decode original UTF-8/image bytes/progress; preview, cancel, corrupt input rejection and replace |

| Partial data loss | Inject IndexedDB transaction abort during replacement and merge; assert destination documents/images remain unchanged; retry succeeds |

| Concurrent writes | Another tab changes the destination after preview; stale merge is rejected and requires fresh choices |

| Keep both / format 2 | Original and renamed copies, independent red/green image pixels and bytes, root/reference document links, separate reading progress; inspect exported manifest version 2 |

| Reopening | Close and relaunch real persistent profiles; verify chosen/current copies and progress without reimporting |

| Second transfer | Restore the actual downloaded format 1 and format 2 archives into a fresh HTTP profile; check both copies, image bytes/pixels, document links and progress |

| v1.7.1 sidebar | Examples initially closed; matching search opens them temporarily; clearing restores closed/open state; no-match empty state; keyboard expansion and manual state survive document selection |

| Phone-sized UI | 390 and 320 px viewports: document list retained, real restore file chooser, restore mode control, dialog fits horizontally, cancel accessible and leaves list intact; existing merge conflict interaction at 390 px |



Counts include existing Node.js codec/planner checks, not just browser scenarios.

Download events and `saveAs` are required: no synthetic archive substitutes for

an actual downloaded UI backup. Failed HTTP downloads, IndexedDB writes, progress,

image pixels or restore assertions fail the job; they are never capability skips.

Browser-specific output lives in `test-results/firefox/` and `test-results/webkit/`.

JSON, failure diagnostics and screenshots are uploaded even on failure, for 7 days.



## Scope and platform limits



- **Offline:** Firefox/WebKit compatibility cases warm the real service worker,

  then make the origin return HTTP 503, including across persistent-profile

  relaunch. Restores/exports use local files and cached resources. This verifies

  an unavailable server, **not a physical/network-disconnect test**. The original

  Chromium suite still uses `context.setOffline(true)`. This avoids conflating

  WebKit's offline-emulation navigation problem with app data loss; see

  [Playwright issue #42775](https://github.com/microsoft/playwright/issues/42775).

  Cache readiness is required; errors are not silently ignored.

- **IndexedDB:** WebKit uses fresh persistent profiles even for the donor and

  second-transfer destination. Playwright WebKit ephemeral/private sessions cannot

  persist image Blobs (upstream [#42795](https://github.com/microsoft/playwright/issues/42795));

  the initial ephemeral-context run stalled on its first Blob transaction. This is

  not worked around by bypassing IndexedDB or removing images. Normal-profile

  transactions and image bytes must pass. Private-mode support remains unverified.

  Real transactions and image Blobs are tested on localhost (a

  secure origin). Persistent-profile relaunch tests disk persistence. Private

  browsing, quota eviction, clearing site data and enterprise policies still need

  environment-specific acceptance. Tests never treat an HTTP storage failure as

  an expected browser limitation.

- **Downloads:** headless Playwright confirms the download event, `.inkread`

  filename and saved bytes. It cannot certify Safari/iOS Files app prompts,

  permissions, share sheet or a user's download location.

- **`file://`:** each compatibility run separately probes secure context, Web

  Crypto and an IndexedDB Blob write/read on the extracted app. Its JSON explicitly

  reports unavailable APIs as local-file restrictions. Even when APIs exist, this

  probe **does not certify a full Firefox/WebKit file transfer**. Full local-file

  backup/restore remains covered by Chromium. A file-origin restriction is not an

  HTTP restore failure; use HTTPS/localhost and a portable backup when needed.

- **WebKit is not Safari:** Linux Playwright WebKit is an engine build, not Apple's

  Safari app. Desktop viewport resizing is not an iPhone/iPad. Real Safari/macOS,

  iOS/iPadOS storage, offline cold launch, native chooser/download and touch/keyboard

  behavior remain unverified. See [Playwright browser documentation](https://playwright.dev/docs/browsers).



A passing CI run must be linked to its exact PR head; adding these tests alone is

not evidence that they passed. Historical v1.7.0/v1.7.1 release runs do not validate

this new matrix.



## Re-export regression found by this matrix



The initial persistent WebKit run restored a 14,634-byte format 1 archive, closed

and reopened the profile, then exported again. Both the generated Blob and the

real download were 29,150 bytes while the manifest declared 14,634 bytes; the

strict decoder correctly rejected it. The extra 14,516 bytes equal the backing

archive minus its 118-byte SVG image. The corrupt image payload was byte-for-byte equal to the entire first archive.

This isolates file-backed slice bounds after IndexedDB rehydration, rather than

an incomplete download.



`decodeBackup` now materializes verified image bytes before they enter IndexedDB,

so storage never receives a slice backed by the uploaded archive. `encodeBackup`

also reads each image into bytes, hashes those same bytes, and appends a fresh Blob.

It checks the read length against the saved Blob size;

format 1/2 and strict decoding stay unchanged. Materialization adds temporary

memory for one image (bounded by the existing 20 MiB per-image limit), and keeps

up to the existing 100 MiB of image payload in the output chunks. Both the

re-export and subsequent fresh-profile restore remain mandatory browser checks.

The regression was observed in Linux Playwright WebKit; Safari/iOS behavior is

not inferred from that result.



The stored-library security fixture supplies the old shared selection and clears any current per-tab file fragment before reloading. Otherwise a legitimate guide bookmark would take precedence over the injected shared selection. Its existing unsafe-path, oversize, sanitization, remote-image and stale-revision assertions remain unchanged. Invalidated tabs must retain their actual file URLs while showing a temporary guide; the selection suite checks this before reload and then verifies safe fallback.



The bounded job deadline increased from 25 to 35 minutes after two Firefox attempts spent 19m33s and 21m58s downloading 55.3 MB of Ubuntu dependencies, leaving only 87/90 and 49/90 completed assertions before cancellation. All original commands, precision, deploy prerequisites and permissions remain. The contract now asserts the fixed 35-minute limit as well as its existing 384 deploy scenarios and mutation cases.



## 同文件多分頁



1.7.10 新增 same-document-progress.mjs：四分頁同一份混合媒體文件，三種關閉順序及未完成 IDB 寫入，完整原生離線重啟逐份驗證段落／比例／圖片像素／圖表／公式字型，另八項含複製後獨立閱讀、離線reload、文件切換、非法／過長／過期片段及舊網址回退，共21項；三引擎均納入 CI。

