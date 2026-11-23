# 1.9.0 扩大识别范围测试

日期：2026-11-23。131/131项本地行为检查通过，包含原有115项回归和新增16项检查。环境：Windows、Chromium 148.0.7778.96、独立浏览器配置、本机HTTP页面；所有资料为虚构资料。

| 套件 | 通过数 |
| --- | --- |
| 真实扩展/原生表单 | 30 / 30 |
| Moka | 15 / 15 |
| 博西双语 | 12 / 12 |
| MoSeeker | 14 / 14 |
| AAC/ATSX与提交 | 16 / 16 |
| 日期与通用格式 | 25 / 25 |
| 原网页助手 | 3 / 3 |
| 新增广泛识别 | 16 / 16 |

## 新增检查

- 编号/必填/Your提示、中英别名、MUI/Vuetify、表格和定义列表自动识别并填写。
- data字段标签、camelCase/snake_case标识和search输入自动匹配。
- 零基数组字段名和英文经历编号正确匹配多段教育与项目。
- 冲突的经历索引和分组不自动猜填。
- 上级联系人字段不误填本人邮箱。
- contenteditable和plaintext-only富文本识别、多行填写及事件发送。
- 富文本默认保留已有内容，显式覆盖后撤销恢复原格式。
- 富文本资料按纯文字写入，不执行HTML。
- 富文本撤销保留用户后续格式修改。
- ARIA关联下拉点击真实唯一选项，支持中英映射并隔离其他菜单。
- ARIA控件通过自身清空按钮撤销。
- 异步可搜索combobox须点击真实建议后才算完成。
- 没有真实搜索建议时恢复原值，不把搜索词计为成功。
- 重复选项或缺少关联菜单时跳过，不使用全页同名选项。
- 组合控件内嵌搜索框不重复识别。
- 隐藏/禁用/不可编辑/提交伪装控件排除，填写不触发提交或勾选协议。

## 范围与方法

原有30项真实MV3扩展/API检查继续通过。新套件加载完整五脚本链，自动扫描并通过真实资料匹配函数选择条目，再填写实际DOM；验证真实选项点击、输入事件、已填保护、撤销和无提交。字段清洗覆盖编号、必填、Your/Please提示及中英文别名。结构覆盖MUI/Vuetify标签、表格、定义列表、data属性、camelCase/snake_case和明确的数组路径。

保留原有资料结构、界面流程及专用平台适配；未改写个人资料。关联下拉只消费自身aria-controls/aria-owns指向的唯一listbox中的真实选项，缺失或重复时跳过；搜索词本身不算完成选择。富文本按纯文字写入，撤销检查内容和格式是否被用户修改。

## 限制

这是本地重建表单验证，本次未向真实招聘网站投递。原有专用平台适配继续优先接管其页面；新增能力主要扩展通用层，不能据此声称完整适配Workday、Greenhouse或其他新平台。未关联菜单、自绘多选/树/日历、跨域或关闭Shadow DOM、附件、协议和验证码仍需按页面处理。异步120毫秒复查不能代替网站后台保存/受理结果。

截图与逐项结果保存在Git忽略的artifacts/current；公开仓库只包含虚构表单与测试代码。[1.8.0历史记录](TEST_REPORT-v1.8.0.zh-CN.md)保留供查阅，不将旧版等价结论套用于新增行为。

技术依据：[W3C combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)、[MDN contenteditable](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/contenteditable)。

## English

All 131 local checks passed, including the existing 115 regressions and 16 new recognition checks. Added editing hosts, linked single-choice ARIA comboboxes, asynchronous real suggestions, framework/table/definition labels, field metadata and indexed records. Fixtures are fictional. Dedicated platform adapters retain priority; these local results do not establish complete support or server-side acceptance on additional live recruiting platforms.
