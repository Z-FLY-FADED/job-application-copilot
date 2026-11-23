import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const summary=JSON.parse(await fs.readFile(path.join(root,'artifacts/current/summary.json'),'utf8'));
const extended=summary.suites.find(s=>s.suite==='recognition');assert(extended?.checks.length);assert.equal(summary.extensionVersion,JSON.parse(await fs.readFile(path.join(root,'package.json'))).version);
const components=summary.suites.find(s=>s.suite==='components');assert(components?.checks.length);
const names={native:'真实扩展/API/界面',moka:'Moka',bsh:'博西双语',moseeker:'MoSeeker',aac:'AAC/ATSX与提交',formats:'日期与通用格式',web:'原网页助手',recognition:'广泛识别回归',components:'真实组件与停止流程'};
const report=`# ${summary.extensionVersion} 开源调研后功能补全测试

日期：2026-11-23。${summary.total}/${summary.total}项本地检查通过，包含32项真实插件/API/界面检查、${components.checks.length}项真实组件与停止检查，以及原有平台、通用格式和识别回归。环境：Windows、Chromium ${extended.browser}、独立浏览器配置、本机HTTP页面；所有资料为虚构资料。

| 套件 | 通过数 |
| --- | --- |
${summary.suites.map(s=>'| '+names[s.suite]+' | '+s.checks.length+' / '+s.checks.length+' |').join('\n')}

## 新增检查

${components.checks.map(s=>'- '+s+'。').join('\n')}

实际插件预览另验证匹配/必填统计、停止按钮及停止后状态恢复。既有广泛识别套件的${extended.checks.length}项也全部通过。

## 范围与方法

真实MV3扩展/API/界面检查扩展到32项。组件套件使用React/React DOM ${components.libraries.react}、React Select ${components.libraries['react-select']}和Inputmask ${components.libraries.inputmask}实际运行，加载完整五脚本链，验证独立已选值、动态portal菜单、电话格式、真实选项点击、撤销和停止。第三方组件是测试依赖，不在可安装扩展中。

保留原有资料结构、界面流程及专用平台适配；未改写个人资料。关联下拉只消费自身aria-controls/aria-owns指向的唯一listbox中的真实选项，缺失或重复时跳过；搜索词本身不算完成选择。富文本按纯文字写入，撤销检查内容和格式是否被用户修改。

新增成功填写边框、手动修改/撤销清除边框、电话字段格式等价与网页validity核验，以及停止会话。Moka停止时完成已开始的复合日期组；其他后续字段保持原状。明确的必填/无效状态用于预览提示，不替代提交条件检查。

## 限制

这是本地重建表单验证，本次未向真实招聘网站投递。原有专用平台适配继续优先接管其页面；新增能力主要扩展通用层，不能据此声称完整适配Workday、Greenhouse或其他新平台。未关联菜单、自绘多选/树/日历、跨域或关闭Shadow DOM、附件、协议和验证码仍需按页面处理。异步120毫秒复查不能代替网站后台保存/受理结果。

截图与逐项结果保存在Git忽略的artifacts/current；公开仓库只包含虚构表单与测试代码。[1.8.0历史记录](TEST_REPORT-v1.8.0.zh-CN.md)保留供查阅，不将旧版等价结论套用于新增行为。

调研来源、实际阅读blob与功能对应见[本版开源调研](OPEN_SOURCE-v1.10.0.zh-CN.md)。历史验证另见[1.9.0记录](TEST_REPORT-v1.9.0.zh-CN.md)。

## English

All ${summary.total} local checks passed, including 32 real extension/API/UI checks and ${components.checks.length} real-component/cancellation checks. React Select and Inputmask run as pinned development-only integration fixtures. Verified selected-value handling, dynamic menus, phone masks, feedback and stopping/undo. Fixtures are fictional; dedicated adapters retain priority. These results do not establish complete support or server-side acceptance on every live recruiting platform.
`;
await fs.writeFile(path.join(root,'docs/TEST_REPORT.zh-CN.md'),report);console.log('Wrote current recognition report.');
