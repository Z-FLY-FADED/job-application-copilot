# Job Application Copilot · 求职快填

[简体中文](README.md) · **English** · [Latest release](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest) · [Verification workflow](https://github.com/Z-FLY-FADED/job-application-copilot/actions/workflows/verify.yml) · [Architecture](docs/ARCHITECTURE.md) · [Test report](docs/TEST_REPORT.zh-CN.md)

**[⬇ Download Windows setup helper](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/JobFill-Setup.exe)** · **[Download extension ZIP](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/jobfill-extension.zip)** · [Windows offline bundle](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/jobfill-windows.zip) · [Checksums](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/SHA256SUMS.txt)

Run the Windows helper to prepare the extension and open browser setup. No Node.js or administrator access is needed. **The first installation still requires Developer mode and Load unpacked confirmation in the browser.** Select the original unpacked directory when updating, then reload the extension. See the [setup steps](installer/INSTALL.en.txt).

A browser extension that maps locally stored profiles to job application fields. Preview the mappings, fill personal information and education, internship, project, award and campus-role records, then review the website. It supports undo, existing-value protection and separate submission checks for supported entry points.

The repository retains the original **职投台** web workspace for job organization, resume summaries, application queues and exports. The web workspace and extension use separate browser storage; profiles are not automatically shared. The application UI remains Chinese.

## Version 1.14.0 · Updated Beisen application forms

- Supports the newer Beisen form used by Dongshan Precision. Select gender, education level, academic degree, English test level, job location, student origin and school through the site's controls.
- Add missing education, internship, campus role, campus practice, award, language and project records. Match internships using the recorded employment type or job title. Project role, description, responsibilities and outcomes have separate source fields.
- Experience start and end dates use month precision. Birth, graduation and award dates on this form require a full date. Supply the missing day in the profile editor before filling.
- Existing form values are kept by default. Resume attachments, consent and submissions are handled on the recruitment site.

## Version 1.13.0 — Direct downloads and Windows setup

- Stable latest-release download links and an offline helper with the extension embedded.
- SHA-256/version validation, backups of replaced files, rollback on write failure and preservation of unrelated local files.
- A stable default directory with the option to select an existing installation; copy the path and open browser setup, leaving final loading confirmation to the user.
- GitHub Actions verifies and publishes the helper, extension ZIP, Windows bundle and checksums. Personal profiles are excluded.

## Version 1.12.0 — Date precision and automatic record creation

- Adapt full profile dates to the year, month or day precision requested by native controls, format attributes, placeholders, date patterns and field length. The preview shows the formatted value.
- Support both month-only and full-date My97 calendars through their menus and confirmation controls, with undo.
- Fill first attempts to create missing project, award and other resume records, rescans the page, then maps and fills the new controls. This also works when a section initially contains only an Add button. The separate prepare button remains available.
- Recognize Chinese and English Add controls and Beisen's flat Continue adding sections. Count existing records, avoid duplicate additions and allow cancellation. Ambiguous controls, unresponsive buttons and one-record-at-a-time dialogs produce explicit notices.
- All 189 standard checks and nine real My97 component checks passed using isolated Chromium profiles and synthetic data. See the [test report](docs/TEST_REPORT.zh-CN.md).

The extension reuses the dates stored in the profile; it does not generate a different random date on every fill. Review the page and save individual records when required. Permissions and local profile storage remain unchanged.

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

Download the complete packages from the latest release. Developers can build the current source version, 1.14.0, using the commands below. [Latest release](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest)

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

Produces `releases/jobfill-extension-1.14.0.zip` and a SHA-256 file. The ZIP contains only the extension, with no personal profiles, browser state or development dependencies.

On Windows, run `npm run package:windows` to compile the native helper with its embedded extension, then `npm run test:installer` to verify installation, updates, backups and rollback. It uses the system .NET Framework compiler and adds no runtime downloads.

## Original web workspace

On Windows, run `启动投递助手.bat`, or open the root `index.html` in a browser. The original web page and business scripts remain unchanged. See the [original Chinese guide](docs/WEB_ASSISTANT.zh-CN.md).

## Tests

```sh
npm ci
npx playwright install chromium
npm run verify
```

`verify` builds the extension, runs eleven suites and checks repository candidates for private data. All 189 local checks passed, including 32 extension/API/UI checks, 18 component/cancellation checks and 14 new date/record-flow checks. The real My97 suite is separate and uses locally supplied component assets.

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
