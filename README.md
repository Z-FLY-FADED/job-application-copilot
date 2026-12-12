# 求职快填 · Job Application Copilot

**简体中文** · [English](README.en.md) · [最新发布](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest) · [验证流程](https://github.com/Z-FLY-FADED/job-application-copilot/actions/workflows/verify.yml) · [架构](docs/ARCHITECTURE.md) · [测试记录](docs/TEST_REPORT.zh-CN.md)

**[⬇ 一键下载 Windows 安装助手](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/JobFill-Setup.exe)** · **[下载插件 ZIP](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/jobfill-extension.zip)** · [Windows 离线完整包](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/jobfill-windows.zip) · [校验文件](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest/download/SHA256SUMS.txt)

Windows 用户双击安装助手即可准备插件文件并打开安装页，无需 Node.js 或管理员权限。**首次安装还需在浏览器中开启开发人员模式并选择“加载已解压的扩展”**；更新时选择原加载目录，再刷新扩展。详见[安装步骤](installer/INSTALL.zh-CN.txt)。

使用保存在本机的资料，识别招聘申请表中的字段，预览对应关系，再填写个人信息、教育、实习、项目、奖项与在校职务。支持撤销、已有内容保护，以及已适配平台的独立提交检查。

本仓库同时保留原有「职投台」网页助手，用于岗位整理、简历画像、投递队列和记录导出。网页助手与浏览器插件分别保存资料，不会自动互相导入。界面保持中文。

## 1.14.0 北森新版招聘表单

- 新增东山精密所用的北森新版表单适配。通过网页控件填写性别、学历、学位、英语等级、意向地点、生源地和学校。
- 支持自动补齐教育、实习、在校职务、在校实践、获奖、语言和项目记录。实习按资料里的实习类型或职务匹配。项目角色、描述、职责和成果分别对应。
- 经历起止时间按月填写。出生日期、毕业时间和获奖时间要求完整年月日。可以先在「编辑资料」补全日期，再返回网页预览。
- 默认保留网页已有资料。简历附件、协议确认和提交在招聘网页处理。

## 1.13.0：直接下载与 Windows 安装助手

- 提供固定的最新版本下载入口，安装助手内置插件，下载后可离线准备安装。
- 校验嵌入包的 SHA-256 和版本；更新前备份会被替换的旧文件，写入失败时恢复；保留其他本地文件。
- 默认使用固定目录，更新可选择原加载目录；自动复制目录并打开所选浏览器安装页，最后加载由用户在浏览器确认。
- GitHub Actions 验证后自动发布安装助手、通用插件 ZIP、Windows 完整包及 SHA256SUMS.txt。源码和附件不含个人资料。

## 1.12.0：日期精度与自动补齐表格

- 按原生日期类型、格式属性、占位提示、日期字段的 pattern 与长度判断填写到年、月或日。完整日期可转换为网站需要的年月格式，预览显示将要填入的日期。
- My97 同时支持年月与年月日模式，继续通过组件自身的菜单和确认入口选择，支持撤销。
- “填入”会先尝试补齐项目、奖项等经历表格，然后重新识别、匹配并填写。零个填写框但已有明确添加入口时也可使用；也保留独立的“补齐经历表格”按钮。
- 支持中英文添加入口及北森平铺区块的“继续添加”。已有记录计入数量；重复点击不重复增行，添加过程可停止。多入口、无响应或逐条保存的弹窗会明确提示。
- 本次 189 项常规检查与 9 项真实 My97 组件检查通过。测试使用独立 Chromium 与虚构资料；详见[测试记录](docs/TEST_REPORT.zh-CN.md)。

插件使用资料中已保存的日期，不在每次填写时重新随机选择月日。填写后仍需核对网页；需要逐条保存的记录由用户保存。本次运行权限和本机个人资料存储方式保持不变。

## 1.11.4：北森／智招聘获奖与经历表单

修复Edge工具栏弹窗下日历原生focus/blur通知受阻的问题，年月菜单可通过DOM事件回退完成选择和确认。实站已使用插件成功填入4条完整获奖日期。日期错误增加记录编号和失败阶段，并优先展示，避免被“保留已有内容”提示遮住。

- 按重复记录容器识别“奖项、获奖级别、获奖日期”，隐藏模板不占记录编号；已有名称可锚定对应资料。
- 支持工作、实习、项目及教育经历的原生年月下拉组；保留部分已填写日期，支持整组撤销。
- My97只读获奖日期通过年份、月份、日期菜单选择；要求完整年月日，只有年月时提示补充准确日期。
- 网页“继续添加”克隆日期控件后，按同一字段UUID归属读取原日历配置，支持动态数字后缀；不借用其他日期字段的格式。
- 适配真实My97的焦点展开及鼠标按下关闭逻辑，已另行通过6项真实日历组件测试（组件文件不随插件或仓库分发）。
- 工作与实习分栏时只匹配类型明确的资料。新增可选“工作类型”，旧备份可继续导入；不存在的选项不自动替代。
- 先在网页展开或添加记录，再点击识别。填后核对并保存各条记录；本适配不自动保存或下一步。

本版175项常规检查及另行6项真实My97组件检查通过，常规套件中24项为按实际页面结构重建的北森专项测试。真实网页已检查结构和日期格式，后台保存与受理不在本次验证范围。

## 1.10.0：开源调研后的功能补全

- React Select式组合框可读取独立选中值，支持动态关联菜单、portal、不可搜索模式与可清空控件的撤销。
- 电话输入允许保持号码不变的格式化显示，并核对网页校验；不会将号码变化或普通编号变化视为成功。
- 新增“停止填写”，保留已完成内容并阻止后续字段；已开始的Moka复合日期完成后停止。
- 成功填写显示绿色边框，手动修改/成功撤销后清除；预览增加已匹配、已标明必填待补和网页无效状态。
- 保留1.9.0的富文本、多语言/布局/字段标识与多段经历识别，权限和个人资料格式不变。

调研了React Select、Inputmask、Folio、philform，见[来源、快照和实现对应](docs/OPEN_SOURCE-v1.10.0.zh-CN.md)。真实组件仅作为开发测试依赖，插件运行不调用其云端服务。

## 安装插件

可从最新发布页下载完整附件。当前源码版本为 1.14.0，开发者也可按下列命令构建。 [最新发布](https://github.com/Z-FLY-FADED/job-application-copilot/releases/latest)

如需从源码构建，准备 Node.js 22 或更新版本及 npm。运行浏览器测试还需要 Playwright Chromium。

```sh
git clone https://github.com/Z-FLY-FADED/job-application-copilot.git
cd job-application-copilot
npm ci
npm run build
```

1. 在Edge打开 `edge://extensions`，或在Chrome打开 `chrome://extensions`。
2. 开启开发人员模式，加载已解压扩展。下载发布包时选择解压后包含 `manifest.json` 的目录。从源码构建时选择 **`dist/extension`**。
3. 点击插件的「编辑资料」，自行填写或导入本机JSON备份，再保存。
4. 在招聘申请表按「识别当前页面 → 核对匹配 → 填入」操作。
5. 页面新增了经历或联动字段时，继续核对新预览并填写；提交前检查实际网页。

更新已有安装时，先导出资料备份，再将新构建内容覆盖到**原加载目录**，在扩展管理页刷新。改变加载目录可能创建新的扩展身份，需要导入本机备份；请通过覆盖刷新更新。插件未上架浏览器商店。

```sh
npm run package
```

生成 `releases/jobfill-extension-1.14.0.zip` 和SHA-256文件。压缩包只含可安装扩展，不包含个人资料、浏览器状态或开发依赖。

在 Windows 上可运行 `npm run package:windows` 构建带内置插件的原生安装助手，再运行 `npm run test:installer` 验证安装、更新、备份和失败回滚。使用系统自带的 .NET Framework 编译器，不添加运行时下载依赖。

## 原网页助手

双击 `启动投递助手.bat`，或用浏览器打开根目录 `index.html`。原网页与业务脚本保持不变；功能和使用方法见[原网页说明](docs/WEB_ASSISTANT.zh-CN.md)。

## 测试

```sh
npm ci
npx playwright install chromium
npm run verify
```

`verify`会构建扩展、运行11组检查，再检查待入库文件。189项本地检查覆盖32项插件/API/界面流程、原有平台与识别回归、18项组件和停止流程检查，以及14项新增日期与动态记录流程检查。真实My97另行运行，使用本地提供的组件资产。测试使用独立浏览器与虚构资料。

组件测试使用React/React DOM 19.3.1、React Select 5.10.2和Inputmask 5.0.10。结果见[本版记录](docs/TEST_REPORT.zh-CN.md)，历史验证见[1.8.0](docs/TEST_REPORT-v1.8.0.zh-CN.md)和[1.9.0](docs/TEST_REPORT-v1.9.0.zh-CN.md)。本地组件/表单验证不代表所有招聘平台的后台保存或最终受理。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 构建 `dist/extension` |
| `npm test` | 构建并运行完整行为测试 |
| `npm run test:web` | 只测原网页助手 |
| `npm run test:my97` | 可选：使用 `JOBFILL_MY97_DIR` 指向本地已授权My97组件目录，验证真实日历；组件不分发，CI不运行此可选项 |
| `npm run check:privacy` | 检查待入库文件中的私人目录、证件号码和凭证特征 |
| `npm run package` | 构建并打包扩展 |
| `npm run report` | 根据最新本地测试结果生成报告 |

测试产物在Git忽略的 `artifacts/`。可设置 `JOBFILL_BROWSER` 指向测试版Chromium，或用 `JOBFILL_EXTENSION_DIR` 指向其他构建目录。旧基线/等价脚本保留作1.8.0历史迁移验证，不用于证明本版新增行为与旧版相同。

## 目录

```text
src/extension/
  content/core/          DOM、控件、填写/撤销状态
  content/adapters/      Moka、MoSeeker、AAC/ATSX、北森/智招聘
  content/submission.js  独立提交检查与防重
  shared/               资料、匹配、文本规则和注入配置
  ui/                   弹窗与资料页逻辑
public/extension/        manifest、HTML、样式与图标
scripts/                 构建、测试、打包与资料检查
tests/fixtures/          虚构资料与本地表单
docs/                    架构、参考与验证记录
dist/extension/          可加载构建；Git忽略
local-private/           本机个人资料与历史归档；Git忽略
artifacts/               测试产物；Git忽略
releases/                打包产物；Git忽略
index.html, app.js, …    保留的原网页助手
```

## 资料与行为边界

- 权限仍是`activeTab`、`scripting`、`storage`；扩展页CSP禁止网络连接。插件自身不调用AI、云端接口或同步服务。填写后，招聘网站会收到所填信息。
- 插件资料使用`chrome.storage.local`；网页助手使用`localStorage`。导出文件未另行加密，需自行保管。
- 个人JSON、简历、历史截图、日志、浏览器状态和归档保存在忽略目录，不进入提交或构建产物。
- 不猜测缺少的日期、时刻或歧义选项；协议/承诺、验证码和附件仍需在网页处理。
- 「检查提交条件」与「提交」是独立动作。仅适用于已适配入口，填写后不会自动提交；最终结果以网页为准。

参考项目见[GitHub阅读记录](docs/REFERENCES.zh-CN.md)。构建与测试方式参考[esbuild官方API](https://esbuild.github.io/api/)和[Playwright扩展测试文档](https://playwright.dev/docs/chrome-extensions)。原有使用范围说明见保留的网页指南，未另加开源许可证。
