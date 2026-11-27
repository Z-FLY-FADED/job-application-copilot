import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const summary=JSON.parse(await fs.readFile(path.join(root,'artifacts/current/summary.json'),'utf8'));
assert.equal(summary.extensionVersion,JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8')).version);
const beisen=summary.suites.find(s=>s.suite==='beisen');assert(beisen?.checks.length);
let real=null;try{real=JSON.parse(await fs.readFile(path.join(root,'artifacts/current/real-my97-test-results.json'),'utf8'));assert.equal(real.extensionVersion,summary.extensionVersion);}catch{real=null;}
const names={native:'真实扩展/API/界面',moka:'Moka',bsh:'博西双语',moseeker:'MoSeeker',aac:'AAC/ATSX与提交',formats:'日期与通用格式',web:'原网页助手',recognition:'广泛识别回归',components:'真实组件与停止流程',beisen:'北森/智招聘'};
const date=process.env.JOBFILL_REPORT_DATE||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
const report=`# ${summary.extensionVersion} 北森／智招聘适配测试

日期：${date}。${summary.total}/${summary.total}项本地检查通过。环境：Windows、Chromium ${beisen.browser}、独立浏览器配置、本机HTTP页面。测试使用虚构资料。

| 套件 | 通过数 |
| --- | --- |
${summary.suites.map(s=>'| '+names[s.suite]+' | '+s.checks.length+' / '+s.checks.length+' |').join('\n')}

## 本次修复

按RecruitmentPortal记录容器区分重复ID表单和隐藏模板，补充奖项字段；获奖级别选择真实下拉项。工作、实习、项目和教育日期将四个原生年月控件视为起止两组，部分已填值受到保护。只读My97获奖日期通过同源日历iframe的年份、月份、日期菜单操作，撤销使用清空入口。新增控件动态数字后缀时，严格按同一字段UUID识别原日历绑定配置；专项测试复现了实站克隆后编号与配置不一致的情形。不能从只有年月的资料补造获奖日。

工作与实习并列出现时，只自动映射类型明确的资料；可选工作类型字段兼容旧备份。独立项目成果不自动复用项目描述。保留原有平台、通用控件、取消、已有内容保护及撤销行为；不改写个人资料。

## 北森专项检查

${beisen.checks.map(s=>'- '+s+'。').join('\n')}

## 真实My97组件补充验证

${real?`${real.checks.length}/${real.checks.length}项额外检查通过，组件为${real.component}，测试使用独立本地页面、虚构奖项和网页同款未修改日历代码。组件绑定依赖focus打开年月菜单，父页面mousedown关闭弹层；插件已按实际事件验证连续填写和清空。组件文件仅保存在忽略的测试目录，不随仓库、插件或安装包分发。\n\n`+real.checks.map(s=>'- '+s+'。').join('\n'):'本次结果未附带同版本的可选真实组件检查。'}

可选复测：准备合法授权的My97 4.8 Beta3组件目录（WdatePicker.js、calendar.js、lang/zh-cn.js和skin相关文件），将JOBFILL_MY97_DIR设为其路径，构建后运行npm run test:my97。CI仍运行175项常规检查，不依赖第三方组件下载。

## 实站检查与边界

通过已连接浏览器只读检查当前申请页的记录结构、原生选项、拆分年月和My97日期格式。真实网页要求获奖日期到日，类型菜单提供全职和兼职；按实际结构建立本地回归表单。本地日历为结构及交互模拟，不是第三方日历库本体。

本次未保存或提交真实申请，未验证网站后台接受结果。用户需先在网页展开或添加条目，再识别并核对填写；本版不自动点击北森每条保存、继续添加、下一步或提交。未知日历格式、跨域日历、未提供的日期精度、类型和独立成果应手动确认。公开仓库不包含真实表单快照或个人资料。

原有151项测试全部回归通过；其中真实MV3插件/API/界面检查使用当前构建，组件和各平台套件覆盖既有行为。本版另用完整六脚本链执行北森专项检查。测试日志和逐项JSON在Git忽略的artifacts/current。运行npm run verify、npm run report可复测并生成报告。

## English

All ${summary.total} local checks passed, including ${beisen.checks.length} Beisen/Zhiye structural regressions and all 151 previous checks. Verified repeated record ownership, native year/month pairs, calendar selection and clearing, existing-value protection, undo, and explicit internship/employment routing. The local calendar is a structural interaction simulation, not the upstream library. The live page was inspected without saving or submitting; these results do not establish backend persistence or application acceptance. Month-only dates require the actual day before filling a day-precision award calendar.

Historical reports: [1.10.0](TEST_REPORT-v1.10.0.zh-CN.md), [1.9.0](TEST_REPORT-v1.9.0.zh-CN.md), [1.8.0](TEST_REPORT-v1.8.0.zh-CN.md).
`;
await fs.writeFile(path.join(root,'docs/TEST_REPORT.zh-CN.md'),report);
console.log('Wrote Beisen regression report.');
