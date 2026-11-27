# 1.10.0 开源调研后功能补全测试

日期：2026-11-23。151/151项本地检查通过，包含32项真实插件/API/界面检查、18项真实组件与停止检查，以及原有平台、通用格式和识别回归。环境：Windows、Chromium 148.0.7778.96、独立浏览器配置、本机HTTP页面；所有资料为虚构资料。

| 套件 | 通过数 |
| --- | --- |
| 真实扩展/API/界面 | 32 / 32 |
| Moka | 15 / 15 |
| 博西双语 | 12 / 12 |
| MoSeeker | 14 / 14 |
| AAC/ATSX与提交 | 16 / 16 |
| 日期与通用格式 | 25 / 25 |
| 原网页助手 | 3 / 3 |
| 广泛识别回归 | 16 / 16 |
| 真实组件与停止流程 | 18 / 18 |

## 新增检查

- 真实React Select可搜索与不可搜索控件识别，支持aria-readonly选择模式。
- 真实React Select动态关联portal菜单、独立选中值和空搜索框正确核验。
- 成功提示标记位于可见组合控件外框。
- 已选值独立于搜索框时仍默认保留。
- 真实可清空React Select通过键盘清除撤销并移除标记。
- 真实不可搜索React Select通过键盘展开并匹配中英文选项。
- 已有React Select显式覆盖后可恢复原选择。
- 预览后的组合控件搜索编辑受保护。
- 真实Inputmask电话格式化保留原号码，并通过网页pattern校验。
- 手动修改清除填写标记，撤销不覆盖新号码。
- 格式未被网页接受的电话不计成功且不标记。
- 电话格式等价规则不扩大到普通编号。
- 原生/ARIA必填与网页无效状态识别。
- 停止填写保留已填项并停止后续字段，阻止并发扫描/重复填写。
- 停止后的填写可撤销，下一次填写正常恢复。
- 真实组件流程不提交申请且不勾选协议。
- Moka停止时完成已开始的复合日期，后续项目字段保持空白。
- 专用AAC适配同样响应停止，不继续填后续字段。

实际插件预览另验证匹配/必填统计、停止按钮及停止后状态恢复。既有广泛识别套件的16项也全部通过。

## 范围与方法

真实MV3扩展/API/界面检查扩展到32项。组件套件使用React/React DOM 19.3.1、React Select 5.10.2和Inputmask 5.0.10实际运行，加载完整五脚本链，验证独立已选值、动态portal菜单、电话格式、真实选项点击、撤销和停止。第三方组件是测试依赖，不在可安装扩展中。

保留原有资料结构、界面流程及专用平台适配；未改写个人资料。关联下拉只消费自身aria-controls/aria-owns指向的唯一listbox中的真实选项，缺失或重复时跳过；搜索词本身不算完成选择。富文本按纯文字写入，撤销检查内容和格式是否被用户修改。

新增成功填写边框、手动修改/撤销清除边框、电话字段格式等价与网页validity核验，以及停止会话。Moka停止时完成已开始的复合日期组；其他后续字段保持原状。明确的必填/无效状态用于预览提示，不替代提交条件检查。

## 限制

这是本地重建表单验证，本次未向真实招聘网站投递。原有专用平台适配继续优先接管其页面；新增能力主要扩展通用层，不能据此声称完整适配Workday、Greenhouse或其他新平台。未关联菜单、自绘多选/树/日历、跨域或关闭Shadow DOM、附件、协议和验证码仍需按页面处理。异步120毫秒复查不能代替网站后台保存/受理结果。

截图与逐项结果保存在Git忽略的artifacts/current；公开仓库只包含虚构表单与测试代码。[1.8.0历史记录](TEST_REPORT-v1.8.0.zh-CN.md)保留供查阅，不将旧版等价结论套用于新增行为。

调研来源、实际阅读blob与功能对应见[本版开源调研](OPEN_SOURCE-v1.10.0.zh-CN.md)。历史验证另见[1.9.0记录](TEST_REPORT-v1.9.0.zh-CN.md)。

## English

All 151 local checks passed, including 32 real extension/API/UI checks and 18 real-component/cancellation checks. React Select and Inputmask run as pinned development-only integration fixtures. Verified selected-value handling, dynamic menus, phone masks, feedback and stopping/undo. Fixtures are fictional; dedicated adapters retain priority. These results do not establish complete support or server-side acceptance on every live recruiting platform.
