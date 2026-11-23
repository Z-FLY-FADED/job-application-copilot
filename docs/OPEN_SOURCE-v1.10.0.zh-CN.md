# 1.10.0 GitHub开源调研与改进

阅读日期：2026-11-23。本次通过GitHub连接器检索求职表单自动填写项目，阅读4个项目的README及相关源文件，再结合现有插件缺口独立实现补充功能。未替换现有框架。

| 来源 | 阅读到的行为或接口 | 本版落实 |
| --- | --- | --- |
| [React Select](https://github.com/JedWatson/react-select)，[Select.tsx](https://github.com/JedWatson/react-select/blob/master/packages/react-select/src/Select.tsx)、[SingleValue.tsx](https://github.com/JedWatson/react-select/blob/master/packages/react-select/src/components/SingleValue.tsx) | 搜索输入和已选值分别维护；菜单打开后才提供aria-controls；不可搜索模式用aria-readonly；键盘展开与清除 | 通用组合框识别可见选中值、动态关联的portal菜单及搜索状态；通过真实选项选择和键盘恢复，不把空搜索框误认为未选择 |
| [Inputmask](https://github.com/RobinHerbots/Inputmask)，[inputHandling.js](https://github.com/RobinHerbots/Inputmask/blob/HEAD/lib/core/inputHandling.js) | 输入显示缓冲区、静态格式字符与号码原值并存 | 电话输入接受号码、加号语义相同的格式化显示，并核对网页validity；号码变化、普通编号变化和不合规pattern仍计失败 |
| [Folio](https://github.com/omarbhl/Folio)，[contentScript.ts](https://github.com/omarbhl/Folio/blob/main/src/content/contentScript.ts) | 成功填写有可见标记；后续输入/修改会清除标记 | 成功后显示绿色边框，组合框标记可见外框；手动修改或成功撤销后清除 |
| [philform](https://github.com/cforcomputer/philform)，[extract.js](https://github.com/cforcomputer/philform/blob/main/src/content/extract.js)、[fill.js](https://github.com/cforcomputer/philform/blob/main/src/content/fill.js) | 提取字段描述；填写可停止；读取结果反馈用户检查 | 增加停止填写、会话互斥、已标明必填与无效状态提示；已开始的Moka复合日期会完成后停止 |

## 实际阅读快照

以下为GitHub返回的文件blob SHA，不是提交SHA。分支链接今后可能更新。

| 项目 / 文件 | blob SHA |
| --- | --- |
| React Select README.md | `99367b05d54623c0351f2217949df423e58a446e` |
| React Select Select.tsx | `146d084e208fd2dccfe4d31f5a9cc3f11376d49c` |
| React Select SingleValue.tsx | `f74bd4d35e3124df79df1dd78a88e104fc3ae34b` |
| Inputmask README.md | `78b7d8ad0b8b2b276b1383a55850164a6b857d7c` |
| Inputmask lib/core/inputHandling.js | `1aa1853375316a738a4bde5ec69c5533978a2822` |
| Folio README.md | `dc420da8a5c535f2c5d2624abfad1ded7e865503` |
| Folio src/content/contentScript.ts | `8891ad5ee5f87402d9dd8cf00ee6edf2da0c1272` |
| philform README.md | `ee84ae8623f3200d3dcda651c66fb3fd13d3a8cf` |
| philform src/content/extract.js | `b36c0a740af87c5a98b144adfed9ae8bdae1ec06` |
| philform src/content/fill.js | `69300b5fea97efa80c3a10064f4ce323aef59b80` |

React Select、Inputmask、Folio的LICENSE文件已阅读，均为MIT；philform的README声明AGPL-3.0。本版参考交互和控件契约，自行实现插件代码。React/React DOM 19.3.1、React Select 5.10.2、Inputmask 5.0.10作为固定版本的开发测试依赖；它们不打入可安装扩展。没有引入上述项目的模型调用、云服务、计费或数据回传。

## 验证方法

增加真实React Select与Inputmask组件测试，而非仅用手写DOM近似：可搜索/不可搜索、portal菜单、已选值、手动搜索保护、撤销、电话格式和网页校验。另用真实安装的插件验证停止按钮、统计与状态恢复；平台控件验证Moka复合日期和AAC停止行为。结果见[测试记录](TEST_REPORT.zh-CN.md)。

## 范围

关联下拉仍要求唯一真实选项；多选、未知自绘控件、跨域iframe及附件等仍按原流程处理。停止保留已完成的内容，可使用撤销恢复；当前控件可能需要短暂完成或退出。必填统计只涵盖已识别且网页明确标注的字段，不等同于网站完整提交校验。

## English

Reviewed React Select, Inputmask, Folio and philform source/README snapshots. Independently implemented selected-value and popup handling, phone-format verification, filled-field feedback, cancellable sessions and explicit required/invalid-field summaries. Pinned third-party components are development-only integration fixtures and are excluded from the installable extension. No cloud/model services were added. Local component tests do not establish acceptance on every live recruiting system.
