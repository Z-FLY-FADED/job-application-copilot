const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { artifact, browserOptions } = require('./helpers.cjs');

const ext=path.resolve(process.env.JOBFILL_EXTENSION_DIR||path.join(__dirname,'../dist/extension'));
const checks=[];
const pass=label=>{checks.push(label);console.log('PASS',label);};
let server,context;

async function verify(){
  const html=fs.readFileSync(path.join(__dirname,'fixtures/beisen-phoenix.html'));
  server=http.createServer((req,res)=>{
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(html);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const pageUrl='http://127.0.0.1:'+server.address().port+'/form';
  context=await chromium.launchPersistentContext(artifact('phoenix-profile-'+Date.now()),{
    ...browserOptions,headless:true,
    args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--enable-unsafe-extension-debugging']
  });
  const page=await context.newPage();
  await page.goto(pageUrl);
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  const extensionId=new URL(worker.url()).hostname;
  const synthetic={
    basic:{name:'样例候选人',gender:'female',email:'resume@example.test',phone:'+86 139-0000-0000',
      birthDate:'1999-07-01',degree:'硕士',academicDegree:'硕士',graduationDate:'2027-06-30',
      studentOrigin:'江苏省苏州市',desiredCity:'苏州',languageLevel:'CET-6',interests:'公开科技活动'},
    education:[
      {school:'示例大学',major:'工程学',degree:'本科',startDate:'2018-09',endDate:'2022-06'},
      {school:'第二示例大学',major:'工程设计',degree:'硕士',startDate:'2024-09-15',endDate:'2027-06'}
    ],
    experience:[
      {company:'示例全职单位',title:'工程师',employmentType:'全职'},
      {company:'示例实习单位',title:'实习生',startDate:'2023-03',endDate:'2023-07',description:'设备调试'},
      {company:'第二示例实习单位',title:'产品助理',employmentType:'实习',startDate:'2026-01',status:'实习中'}
    ],
    campusRoles:[{name:'学生志愿者',description:'协调活动',startDate:'2019-06',endDate:'2020-06'}],
    campusPractices:[
      {name:'工程社团',description:'实践组织',startDate:'2021-10',endDate:'2022-05'},
      {name:'志愿小组',description:'社区活动',startDate:'2026-03',status:'进行中'}
    ],
    awards:[{name:'示例奖项',date:'2024-02-29',level:'校级',description:'公开样例'}],
    languages:[{name:'英文',proficiency:'熟练',speaking:'入门',reading:'精通'},{name:'日语',proficiency:'入门'}],
    projects:[
      {name:'样机甲',role:'机械设计',description:'原型验证',responsibilities:'设计转接件',outcome:'完成样机'},
      {name:'样机乙',description:'完整项目段落'}
    ]
  };
  await worker.evaluate(profile=>chrome.storage.local.set({profile}),synthetic);
  await page.bringToFront();
  const tabId=await worker.evaluate(async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});return tab.id;});
  const cdp=await context.browser().newBrowserCDPSession();
  const {targetInfos}=await cdp.send('Target.getTargets',{filter:[{type:'tab',exclude:false}]});
  await cdp.send('Extensions.triggerAction',{id:extensionId,targetId:targetInfos.find(t=>t.url===pageUrl).targetId});
  const popup=await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const click=async id=>{
    await page.bringToFront();
    await popup.evaluate(id=>document.getElementById(id).click(),id);
    await popup.waitForFunction(()=>!document.getElementById('scan').disabled,null,{timeout:60000});
  };
  const engine=(method,arg)=>worker.evaluate(async({tabId,method,arg})=>{
    const [result]=await chrome.scripting.executeScript({target:{tabId},func:async(m,a)=>globalThis.__jobFill[m](a),args:[method,arg??null]});
    return result.result;
  },{tabId,method,arg});
  const row=(section,label,index=0)=>page.locator(`[data-section="${section}"] .form`).nth(index).locator(`[data-label="${label}"]`);
  const textAt=(section,label,index)=>row(section,label,index).locator('input,textarea').inputValue();
  const chosen=(section,label,index)=>row(section,label,index).locator('.selection').allTextContents();
  const request=(snap,section,label,value,index=null,overwrite=false)=>{
    const field=snap.fields.find(f=>f.context===section&&f.label===label&&f.recordIndex===index);
    assert(field,`missing field ${section}/${label}/${index}`);
    return {scanId:snap.scanId,items:[{id:field.id,key:field.key,value}],overwrite};
  };

  await click('scan');
  let snap=await engine('scan');
  assert(snap.phoenix&&snap.canPrepare);
  assert.equal(snap.fields.filter(f=>f.label==='性别').length,1);
  assert(snap.fields.some(f=>f.label==='手机号码'&&f.required&&f.filled));
  assert(snap.fields.some(f=>f.label==='毕业时间'&&f.dateFormat==='YYYY-MM-DD'));
  assert(snap.fields.some(f=>f.label==='开始时间'&&f.dateFormat==='YYYY-MM'));
  assert(!snap.fields.some(f=>f.label==='简历附件'||f.label==='请选择'||!f.context));
  const schema=await import(pathToFileURL(path.join(ext,'schema.js')));
  const all=schema.entries(schema.cleanProfile(synthetic));
  const mapped=(context,label)=>schema.suggest(snap.fields.find(f=>f.context===context&&f.label===label),all);
  assert.equal(mapped('实习经历','单位名称'),'experience.1.company');
  assert.equal(mapped('项目经历','项目中职责'),'projects.0.responsibilities');
  assert.equal(mapped('个人信息','生源地'),'basic.studentOrigin');
  pass('识别实际 Phoenix 表单的控件、必填和分区，排除上传入口与内部占位输入框');

  await click('scan');
  await click('fill');
  const status=await popup.locator('#status').innerText();
  assert(!status.includes('未填入')||status.includes('保留已有内容'),status);
  assert.equal(await textAt('个人信息','姓名'),'样例候选人');
  assert.equal(await textAt('个人信息','手机号码'),'13800000000');
  assert.equal(await row('个人信息','性别').locator('.phoenix-radio--checked').textContent(),'女');
  assert.deepEqual(await chosen('个人信息','最高学历'),['硕士研究生']);
  assert.deepEqual(await chosen('个人信息','最高学位'),['硕士']);
  assert.deepEqual(await chosen('个人信息','英语等级'),['六级']);
  assert.deepEqual(await chosen('投递意向','意向工作地点'),['江苏省/苏州市/昆山市']);
  assert.deepEqual(await chosen('个人信息','生源地'),['江苏省/苏州市']);
  assert(await page.evaluate(()=>optionClicks>=10));
  pass('真实扩展弹窗按候选项填性别、学历、学位、英语等级、地点和生源地，保留已有手机号');

  assert.deepEqual(await chosen('个人信息','出生日期'),['1999/07/01']);
  assert.deepEqual(await chosen('个人信息','毕业时间'),['2027/06/30']);
  assert.deepEqual(await chosen('教育经历','开始时间',1),['2024年09月']);
  assert.deepEqual(await chosen('获奖情况','获奖时间'),['2024/02/29']);
  assert.deepEqual(await chosen('获奖情况','获奖级别'),['院校级']);
  assert.equal(await row('教育经历','学校名称',1).locator('input').getAttribute('data-selected'),'true');
  assert(await page.evaluate(()=>yearPages>0));
  pass('区分月历与日历，跨十年、闰日、相邻月和学校候选值均经网页控件确认');

  assert.equal(await page.evaluate(()=>adds),5);
  assert.equal(await textAt('实习经历','单位名称',0),'示例实习单位');
  assert.equal(await textAt('实习经历','单位名称',1),'第二示例实习单位');
  assert.equal(await page.locator('[data-section="实习经历"] input[type=checkbox]').nth(1).isChecked(),true);
  assert.equal(await page.locator('[data-section="在校实践"] input[type=checkbox]').nth(1).isChecked(),true);
  assert.equal(await textAt('项目经历','项目成果',0),'完成样机');
  assert.equal(await textAt('项目经历','项目成果',1),'');
  assert.deepEqual(await chosen('语言能力','语言类型',1),['日语']);
  await click('fill');
  assert.equal(await page.evaluate(()=>adds),5);
  pass('只添加缺少的记录，实习分区不使用全职资料，二次填写不重复增行且不复制项目描述');

  const undone=await engine('undo');
  assert(undone.restored>30,JSON.stringify(undone));
  assert.equal(undone.skipped,1);
  assert.equal(await textAt('教育经历','学校名称',1),'');
  assert.deepEqual(await chosen('个人信息','出生日期'),[]);
  assert.deepEqual(await chosen('个人信息','生源地'),[]);
  assert.equal(await page.locator('[data-section="实习经历"] input[type=checkbox]').nth(1).isChecked(),false);
  assert.equal(await textAt('个人信息','手机号码'),'13800000000');
  pass('撤销恢复日历、下拉、地区、文本和至今状态，不能清空的单选报告待核对');

  for(const [category,label,value,index,warning] of [
    ['个人信息','毕业时间','2027-06',null,/精度不足/],
    ['获奖情况','获奖时间','2023-02-29',0,/日期不存在/],
    ['获奖情况','获奖时间','2024-02-13',0,/日期不可选/],
    ['个人信息','生源地','朝阳区',null,/多个匹配/],
    ['投递意向','意向工作地点','上海市',null,/没有唯一匹配/],
    ['个人信息','手机号码','+1 415 555 0123',null,/国际区号/]
  ]){
    snap=await engine('scan');
    const result=await engine('fill',request(snap,category,label,value,index,true));
    assert.equal(result.filled,0,JSON.stringify(result));
    assert.match(result.skipped[0],warning);
  }
  assert.equal(await page.locator('.common-unmodeled-layer__layerContent').count(),0);
  snap=await engine('scan');
  let result=await engine('fill',request(snap,'个人信息','手机号码','+86 139-0000-0000',null,true));
  assert.equal(result.filled,1);
  assert.equal(await textAt('个人信息','手机号码'),'13900000000');
  await engine('undo');
  pass('拒绝缺失精度、禁用日期、重复地区和不符区号，并按网页现有区号填写电话号码');

  await row('教育经历','学校名称').locator('input').fill('第二示例大学');
  snap=await engine('scan');
  const majors=snap.fields.filter(f=>f.context==='教育经历'&&f.label==='专业名称');
  assert.deepEqual(majors.map(f=>schema.suggest(f,all)),['education.1.major','education.0.major']);
  pass('已有记录按学校匹配，空白记录使用尚未匹配的资料，避免重复填同一段');

  snap=await engine('scan');
  const original=request(snap,'教育经历','专业名称','不应覆盖',0,true);
  await row('教育经历','学校名称').locator('input').fill('用户已更换学校');
  result=await engine('fill',original);
  assert.equal(result.filled,0);
  assert.match(result.skipped[0],/记录已变化/);
  assert.equal(await textAt('教育经历','专业名称'),'');
  snap=await engine('scan');
  const moving=request(snap,'教育经历','专业名称','不应写到其他条',1);
  await page.locator('[data-section="教育经历"] .ux-standard-form').nth(1).evaluate(el=>el.parentElement.prepend(el));
  result=await engine('fill',moving);
  assert.equal(result.filled,0);
  assert.match(result.skipped[0],/记录已变化/);
  pass('预览后更改所属记录或重新排序时，拦截旧映射写入');

  const legacy=schema.cleanProfile({basic:{graduationDate:'2026-06'},education:[{school:'旧备份学校'}]});
  assert.equal(legacy.basic.graduationDate,'2026-06');
  assert.equal(legacy.education[0].school,'旧备份学校');
  assert.deepEqual(legacy.languages,[]);
  assert.equal(schema.mergeSections(legacy,{languages:[{name:'英语'}]}).languages.length,1);
  assert(!(await engine('checkSubmission')).ready);
  assert.equal(await page.evaluate(()=>submits+saves),0);
  pass('旧资料可读取，新分区可合并，填写与撤销没有触发网页提交');

  fs.writeFileSync(artifact('beisen-phoenix-test-results.json'),JSON.stringify({checks,browser:context.browser().version()},null,2));
}

verify().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{await context?.close();server?.close();});
