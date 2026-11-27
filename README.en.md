# Job Application Copilot · 求职快填

[简体中文](README.md) · **English** · [v1.8.0 release](https://github.com/Z-FLY-FADED/job-application-copilot/releases/tag/v1.8.0) · [Verification workflow](https://github.com/Z-FLY-FADED/job-application-copilot/actions/workflows/verify.yml) · [Architecture](docs/ARCHITECTURE.md) · [Test report](docs/TEST_REPORT.zh-CN.md)

A browser extension that maps locally stored profiles to job application fields. Preview the mappings, fill personal information and education, internship, project, award and campus-role records, then review the website. It supports undo, existing-value protection and separate submission checks for supported entry points.

The repository retains the original **职投台** web workspace for job organization, resume summaries, application queues and exports. The web workspace and extension use separate browser storage; profiles are not automatically shared. The application UI remains Chinese.

## Version 1.11.4 — Beisen / Zhiye awards and experience

Handle missing native focus/blur notifications while the Edge toolbar popup is open. Calendar menus use DOM-event fallbacks to select and commit the year/month. Four complete award dates were filled through the extension on the live application page. Failures now identify the record and calendar stage, ahead of routine existing-value notices.

- Scope repeated awards by their record containers, ignoring hidden templates and anchoring populated records by name.
- Fill native year/month pairs for work, internship, project and education records. Preserve partially completed dates and undo each pair together.
- Select My97 award dates through the actual calendar menus. A day is required; month-only source dates remain blank with a precise explanation.
- Resolve calendar configuration for cloned controls whose UUID gains a numeric suffix, scoped to the same field instead of neighboring date controls.
- Use the real My97 focus-to-open and mousedown-to-dismiss behavior; six additional integration checks use locally supplied component assets that are not redistributed.
- Keep explicit internships separate from employment when both sections exist. An optional employment-type field is backward compatible with older backups; unavailable options are never substituted.
- Expand or add records on the website before scanning. Review and save records on the website after filling; this adapter does not save or advance the application.

All 175 standard local checks and six additional real My97 component checks passed. The standard suite includes 24 Beisen structural regressions. The live page was inspected for markup and date formats; backend persistence and application acceptance were not tested.

## Version 1.10.0 — Source-informed improvements

- Read committed values separately from React Select search text; support dynamic portal menus, non-searchable controls and undo of clearable selections.
- Verify formatted phone inputs by unchanged digits/plus semantics and browser validity; do not relax verification for other identifiers.
- Stop an active fill while retaining completed values. Started Moka composite dates finish before stopping.
- Show a green outline after success and clear it after manual edits/undo. Preview explicit required and invalid-field metadata.
- Retain the 1.9.0 recognition features, existing profile format and permissions.

Reviewed React Select, Inputmask, Folio and philform: [sources and implementation mapping](docs/OPEN_SOURCE-v1.10.0.zh-CN.md). Third-party components are development-only test fixtures; no cloud/model services were added to the extension.

## Install the extension

For 1.11.4, download `jobfill-extension` from a successful [workflow run](https://github.com/Z-FLY-FADED/job-application-copilot/actions/workflows/verify.yml), or build from source below. The 1.8.0 release link above is retained for older downloads and does not include the new recognition features.

To build from source, install Node.js 22 or newer and npm. Browser tests also require Playwright Chromium.

```sh
git clone https://github.com/Z-FLY-FADED/job-application-copilot.git
cd job-application-copilot
npm ci
npm run build
```

1. Open `edge://extensions` or `chrome://extensions`.
2. Enable Developer mode and load the unpacked extension. For the release ZIP, select the extracted folder containing `manifest.json`. For a source build, select **`dist/extension`**.
3. Open the profile editor, enter your data or import a local JSON backup, and save.
4. On an application form, select **识别当前页面** (scan), review the mappings, then **填入** (fill).
5. Review newly created fields after dynamic updates and inspect the website before submitting.

For an existing installation, export a backup, copy the new build over the **original unpacked directory**, and reload the extension. Loading from a different directory may create another extension identity and require importing your local backup. Update by replacing and reloading. This is not a browser-store release.

```sh
npm run package
```

Produces `releases/jobfill-extension-1.11.4.zip` and a SHA-256 file. The ZIP contains only the extension, with no personal profiles, browser state or development dependencies. A successful GitHub Actions run also provides a `jobfill-extension` artifact.

## Original web workspace

On Windows, run `启动投递助手.bat`, or open the root `index.html` in a browser. The original web page and business scripts remain unchanged. See the [original Chinese guide](docs/WEB_ASSISTANT.zh-CN.md).

## Tests

```sh
npm ci
npx playwright install chromium
npm run verify
```

`verify` builds the extension, runs ten suites and checks repository candidates for private data. All 175 local checks passed, including 32 real extension/API/UI checks and 18 real-component and cancellation checks, plus the platform/recognition regressions.

Integration fixtures pin React/React DOM 19.3.1, React Select 5.10.2 and Inputmask 5.0.10. See the [current report](docs/TEST_REPORT.zh-CN.md) and historical [1.8.0](docs/TEST_REPORT-v1.8.0.zh-CN.md)/[1.9.0](docs/TEST_REPORT-v1.9.0.zh-CN.md) reports. Tests use fictional data and isolated local forms/components; they do not establish live website persistence or application acceptance.

| Command | Purpose |
| --- | --- |
| `npm run build` | Build `dist/extension` |
| `npm test` | Build and run all behavior suites |
| `npm run test:web` | Test the original web workspace |
| `npm run test:my97` | Optional: set `JOBFILL_MY97_DIR` to locally licensed My97 assets; assets are not redistributed and this optional test is not run in CI |
| `npm run check:privacy` | Check private paths, identity-number patterns and credentials |
| `npm run package` | Build and package the extension |
| `npm run report` | Generate a report from the latest local test output |

Test output is written to the ignored `artifacts/` directory. `JOBFILL_BROWSER` can select a test Chromium executable; `JOBFILL_EXTENSION_DIR` can select another build. Legacy baseline/equivalence scripts are retained for the 1.8.0 migration and do not assert equality of this release’s new behavior.

## Layout

```text
src/extension/
  content/core/          DOM, controls, fill/undo state
  content/adapters/      Moka, MoSeeker, AAC/ATSX, Beisen/Zhiye
  content/submission.js  Separate submission checks and duplicate prevention
  shared/               Profile schema, matching, text rules, injection configuration
  ui/                   Popup and profile editor
public/extension/       Manifest, HTML, CSS, icons
scripts/                Build, test, package and privacy checks
tests/fixtures/         Fictional profiles and local forms
docs/                   Architecture, references and verification records
dist/extension/         Generated extension; ignored
local-private/          Personal data and local archives; ignored
artifacts/              Test output; ignored
releases/               Packaged builds; ignored
index.html, app.js, …    Retained original web workspace
```

## Data and behavior

- Permissions remain `activeTab`, `scripting` and `storage`. The extension-page CSP blocks network connections. The extension itself does not call AI services, cloud APIs or profile synchronization. Recruiting websites receive the information you fill into them.
- Extension profiles use `chrome.storage.local`; the web workspace uses `localStorage`. Exported files are not separately encrypted.
- Personal JSON, resumes, historical screenshots, logs, browser state and archives stay in ignored local directories and are excluded from commits and builds.
- Missing date precision, missing time and ambiguous options are skipped. Agreements, declarations, CAPTCHAs and attachment uploads require manual handling.
- Submission checking and submission are separate actions for supported entry points. Filling does not automatically submit. Verify the final result on the website.

See the [reference projects](docs/REFERENCES.zh-CN.md), [esbuild API](https://esbuild.github.io/api/) and [Playwright extension testing guide](https://playwright.dev/docs/chrome-extensions). The original usage notice is retained in the web guide; no additional open-source license is introduced.
