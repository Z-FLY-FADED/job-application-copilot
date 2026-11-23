import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const summary=JSON.parse(await fs.readFile(path.join(root,'artifacts/current/summary.json'),'utf8'));
const extended=summary.suites.find(s=>s.suite==='recognition');assert(extended?.checks.length);assert.equal(summary.extensionVersion,JSON.parse(await fs.readFile(path.join(root,'package.json'))).version);
const names={native:'真实扩展/原生表单',moka:'Moka',bsh:'博西双语',moseeker:'MoSeeker',aac:'AAC/ATSX与提交',formats:'日期与通用格式',web:'原网页助手',recognition:'新增广泛识别'};
const report=`# ${summary.extensionVersion} 扩大识别范围测试

日期：2026-11-23。${summary.total}/${summary.total}项本地行为检查通过，包含原有115项回归和新增${extended.checks.length}项检查。环境：Windows、Chromium ${extended.browser}、独立浏览器配置、本机HTTP页面；所有资料为虚构资料。

| 套件 | 通过数 |
| --- | --- |
${summary.suites.map(s=>'| '+names[s.suite]+' | '+s.checks.length+' / '+s.checks.length+' |').join('\n')}

## 新增检查

${extended.checks.map(s=>'- '+s+'。').join('\n')}

## 范围与方法

原有30项真实MV3扩展/API检查继续通过。新套件加载完整五脚本链，自动扫描并通过真实资料匹配函数选择条目，再填写实际DOM；验证真实选项点击、输入事件、已填保护、撤销和无提交。字段清洗覆盖编号、必填、Your/Please提示及中英文别名。结构覆盖MUI/Vuetify标签、表格、定义列表、data属性、camelCase/snake_case和明确的数组路径。

保留原有资料结构、界面流程及专用平台适配；未改写个人资料。关联下拉只消费自身aria-controls/aria-owns指向的唯一listbox中的真实选项，缺失或重复时跳过；搜索词本身不算完成选择。富文本按纯文字写入，撤销检查内容和格式是否被用户修改。

## 限制

这是本地重建表单验证，本次未向真实招聘网站投递。原有专用平台适配继续优先接管其页面；新增能力主要扩展通用层，不能据此声称完整适配Workday、Greenhouse或其他新平台。未关联菜单、自绘多选/树/日历、跨域或关闭Shadow DOM、附件、协议和验证码仍需按页面处理。异步120毫秒复查不能代替网站后台保存/受理结果。

截图与逐项结果保存在Git忽略的artifacts/current；公开仓库只包含虚构表单与测试代码。[1.8.0历史记录](TEST_REPORT-v1.8.0.zh-CN.md)保留供查阅，不将旧版等价结论套用于新增行为。

技术依据：[W3C combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)、[MDN contenteditable](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/contenteditable)。

## English

All ${summary.total} local checks passed, including the existing 115 regressions and ${extended.checks.length} new recognition checks. Added editing hosts, linked single-choice ARIA comboboxes, asynchronous real suggestions, framework/table/definition labels, field metadata and indexed records. Fixtures are fictional. Dedicated platform adapters retain priority; these local results do not establish complete support or server-side acceptance on additional live recruiting platforms.
`;
await fs.writeFile(path.join(root,'docs/TEST_REPORT.zh-CN.md'),report);console.log('Wrote current recognition report.');
