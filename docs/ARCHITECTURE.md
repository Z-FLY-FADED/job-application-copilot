# 架构 / Architecture

1.8.0将1.7.0整理为可构建模块，保留页面交互、资料接口和适配器顺序。原网页助手保持原状。

Version 1.8.0 organizes the previous implementation into buildable modules while retaining interaction, data contracts and adapter order. The original web workspace remains in place.

```mermaid
flowchart LR
  UI[Popup / Profile editor] --> Profile[Schema + local storage]
  UI --> Matching[Semantic matching]
  UI --> Content[Injected scripts]
  Content --> Core[DOM + controls + scan/fill/undo]
  Content --> Adapters[Moka / MoSeeker / AAC / Beisen]
  Adapters --> Core
  Content --> Submit[Separate submission checks]
  Build[Local esbuild] --> Package[dist/extension]
```

| 层 / Layer | 源码 / Source | 职责 / Responsibility |
| --- | --- | --- |
| DOM | `src/extension/content/core/dom.js` | 标签、可编辑性、分组、值写入和事件 / labels, eligibility, grouping and events |
| 控件 / Controls | `src/extension/content/core/controls.js` | 日期、单选、下拉和约束 / dates, radio/select and validation |
| 日期 / Dates | `src/extension/content/core/dates.js` | 目标控件格式、精度推断与转换 / requested format, precision inference and conversion |
| 增行 / Records | `src/extension/content/core/records.js` | 分区添加入口、已有记录计数、进度验证与停止 / scoped Add controls, counting, progress verification and cancellation |
| 会话 / Session | `src/extension/content/core/engine.js` | 预览身份、扫描快照、填写和撤销 / snapshot identity, scan, fill and undo |
| 平台 / Platforms | `src/extension/content/adapters/` | 平台控件与增行 / platform controls and repeated records |
| 提交 / Submission | `src/extension/content/submission.js` | 必填、预览/确认、防重 / required checks, preview/confirmation and duplicate prevention |
| 资料 / Profile | `src/extension/shared/profile.js` | 定义、清洗、增量合并、存储 / definitions, cleaning, merging and storage |
| 匹配 / Matching | `src/extension/shared/matching.js` | 别名、上下文和显式标签 / aliases, context and explicit semantics |
| 界面 / UI | `src/extension/ui/` + `public/extension/` | 原界面、资料编辑与预览 / existing UI, editor and preview |
| 安装 / Setup | `installer/` + `scripts/build-installer.mjs` | 原生离线文件准备、备份、回滚与浏览器安装引导 / native offline preparation, backups, rollback and browser setup guidance |

构建时由`package.json`注入版本号；输出继续使用原文件名、`globalThis.__jobFill`接口及`schema.js`导出。适配器包装该接口并保留重复注入状态。

The build injects the package version and retains output file names, `globalThis.__jobFill` and `schema.js` exports. Adapter wrappers preserve state across repeated injection.

构建只读取扩展源码、公共资源和版本；打包只读取生成的扩展。`local-private`不参与构建或测试资料加载。Git忽略本机资料、浏览器状态和生成物。

The builder reads extension source, public assets and version metadata. Packaging reads only the generated extension. Private archives are not build inputs or test fixtures; private and generated state are ignored by Git.

两版通过同一套行为检查，并逐项比较6类页面的扫描/匹配、界面文件、manifest和资料接口。本机表单测试不替代真实网站后台验收。

Both versions run the same behavior suites. Six form types, UI files, manifest and profile interfaces are also compared directly. Local fixtures do not establish live backend acceptance.

## 1.9.0 recognition extension

通用层新增types.js（控件类型/值读取）与combobox.js（关联菜单选择/撤销）。DOM扫描可识别富文本、框架标签、表格/定义列表和结构化经历路径；匹配层扩展标签清洗与别名，保持歧义和联系人排除。已有专用平台适配继续优先接管其表单。

The generic core adds control type/value helpers and linked-combobox selection/undo. DOM metadata supports editing hosts, framework/table/definition labels and indexed record paths. Matching adds label cleanup and aliases while retaining ambiguity/contact exclusions. Existing dedicated adapters retain priority on their supported forms.

## 1.10.0 session and feedback

最外层session.js统一管理活动填写/停止，阻止并发填写或扫描。通用与专用适配器检查同一个会话标志；Moka完成已开始日期组后停止。feedback.js管理成功边框，validation.js仅在电话字段允许格式等价。types.js的选中值与搜索状态分别读取。必填统计只覆盖明确标注且已识别的字段。

The outer session wrapper owns cancellation and mutual exclusion. Adapters share the same operation flag; started Moka dates complete before stopping. Feedback marks verified fields, while format equivalence is limited to phone controls. Selected values and search state are read separately. Required counts cover explicitly marked, recognized fields only.

## 1.11.0 Beisen / Zhiye records

`beisen-dom.js`识别重复ID的RecruitmentPortal记录边界，通用引擎跳过这些记录内控件；`beisen.js`将专用字段与通用扫描结果合并，其他页面继续转发到原适配器。只读My97日期通过同源日历iframe的真实菜单操作。年月下拉按逻辑日期组验证并撤销，保留部分已填值；隐藏同步字段由网站自身事件处理。未匹配的精度、类型与独立项目成果不自动推断。

The Beisen wrapper combines dedicated record descriptors with generic fields while preserving the existing adapters on other pages. Native date pairs are verified and undone as groups; My97 dates use the same-origin calendar UI. Hidden synchronization fields are left to website event handlers. The optional employment-type profile field preserves import compatibility. Record saves, final submissions and backend acceptance remain outside this adapter.

## 1.11.4 focus-notification fallback

Edge工具栏弹窗持有焦点时，日历input.focus()/blur()可能不触发站点的菜单处理器。菜单未展开时补发DOM focus事件，并在真实选项点击后派发blur确认；继续通过真实日期单元格点击和输入值核验确认成功。逐字段失败阶段与记录编号只留在页面和返回结果，不写入持久存储。真实My97可选测试现在运行于MV3隔离环境，并模拟原生focus/blur通知受阻；旧1.11.2在同一测试中失败，新版通过。
