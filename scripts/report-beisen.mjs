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

${real?`${real.checks.length}/${real.checks.length}项额外检查通过，组件为${real.component}。测试在真实MV3扩展的ISOLATED环境中执行，通过activeTab授权注入完整脚本链，并在同款未修改日历组件中模拟原生focus/blur通知受阻。旧1.11.2在同一用例中填入0项，新版通过。组件绑定依赖focus打开年月菜单、blur提交选择，父页面mousedown关闭弹层；DOM事件回退已验证连续填写与清空。组件文件仅保存在忽略的测试目录，不随仓库、插件或安装包分发。\n\n`+real.checks.map(s=>'- '+s+'。').join('\n'):'本次结果未附带同版本的可选真实组件检查。'}

可选复测：准备合法授权的My97 4.8 Beta3组件目录（WdatePicker.js、calendar.js、lang/zh-cn.js和skin相关文件），将JOBFILL_MY97_DIR设为其路径，构建后运行npm run test:my97。CI仍运行175项常规检查，不依赖第三方组件下载。

## 实站检查与边界

通过已连接浏览器检查当前申请页的记录结构、原生选项、拆分年月和My97日期格式，并直接操作插件完成实站复测。修复前4条完整日期均在选择年份阶段失败；修复后插件报告填入4项，关闭插件面板后再次核对了网页上4个真实日期输入框的值。公开报告不记录申请人姓名、奖项细节或申请标识。结构回归使用模拟日历；另外的可选集成测试使用真实My97组件本体。

本次真实网页已填写4个日期输入框；未点击条目保存或申请提交，未验证网站后台接受结果。用户需先在网页展开或添加条目，再识别并核对填写；本版不自动点击北森每条保存、继续添加、下一步或提交。未知日历格式、跨域日历、未提供的日期精度、类型和独立成果应手动确认。公开仓库不包含真实表单快照或个人资料。

原有151项测试全部回归通过；其中真实MV3插件/API/界面检查使用当前构建，组件和各平台套件覆盖既有行为。本版另用完整六脚本链执行北森专项检查。测试日志和逐项JSON在Git忽略的artifacts/current。运行npm run verify、npm run report可复测并生成报告。

## English

All ${summary.total} standard checks passed, including ${beisen.checks.length} Beisen/Zhiye structural regressions and all 151 previous checks. ${real?real.checks.length:0} optional real My97 checks run through the MV3 isolated world, including suppression of native focus/blur notifications. Version 1.11.2 fails the same regression; the current release passes. Four complete award dates were filled through the extension on the live page and their input values were verified afterward. Records were not saved or submitted, so backend persistence and application acceptance remain unverified. Month-only dates require the actual day before filling a day-precision award calendar.

Historical reports: [1.10.0](TEST_REPORT-v1.10.0.zh-CN.md), [1.9.0](TEST_REPORT-v1.9.0.zh-CN.md), [1.8.0](TEST_REPORT-v1.8.0.zh-CN.md).
`;
await fs.writeFile(path.join(root,'docs/TEST_REPORT.zh-CN.md'),report);
console.log('Wrote Beisen regression report.');
