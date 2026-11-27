const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {browserOptions,artifact}=require('./helpers.cjs'); const root=path.resolve(__dirname,'..'),assets=path.resolve(process.env.JOBFILL_MY97_DIR||''); if(!process.env.JOBFILL_MY97_DIR)throw Error('Set JOBFILL_MY97_DIR to a local licensed My97 asset directory.');let server,browser;const passed=[];
const check=name=>{passed.push(name);console.log('PASS',name);};
(async()=>{
 server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname.startsWith('/date_picker/')){const file=path.resolve(assets,url.pathname.slice(13));if(!file.startsWith(assets+path.sep)||!fs.existsSync(file)){res.statusCode=404;return res.end();}res.setHeader('content-type',file.endsWith('.css')?'text/css':'text/javascript');return res.end(fs.readFileSync(file));}
 res.setHeader('content-type','text/html;charset=utf-8');let html=fs.readFileSync(path.join(root,'tests/fixtures/beisen-fixture.html'),'utf8');html='<script src="/date_picker/WdatePicker.js"></script>'+html+`<script>
 document.querySelectorAll('iframe').forEach(e=>e.remove());document.querySelectorAll('input.Wdate').forEach(e=>e.onclick=function(){WdatePicker({dateFmt:'yyyy/MM/dd',lang:'zh-cn'});});
 // Model missing native focus notifications while an extension toolbar popup owns focus.
 window.suppressedCalendarFocus=0;const guarded=new WeakSet();
 function guard(){for(const frame of document.querySelectorAll('iframe')){const d=frame.contentDocument;if(!d||guarded.has(d))continue;guarded.add(d);for(const type of ['focus','blur'])d.addEventListener(type,e=>{if(e.isTrusted&&e.target.matches('#dpTitle input')){window.suppressedCalendarFocus++;e.stopImmediatePropagation();}},true);frame.addEventListener('load',guard);}}
 new MutationObserver(guard).observe(document.body,{childList:true,subtree:true});
 </script>`;res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const ext=path.resolve(process.env.JOBFILL_EXTENSION_DIR||path.join(root,'dist/extension'));browser=await chromium.launchPersistentContext(artifact('my97-profile-'+Date.now()),{...browserOptions,headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--enable-unsafe-extension-debugging']});const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
 const worker=browser.serviceWorkers()[0]||await browser.waitForEvent('serviceworker'),id=new URL(worker.url()).hostname;
 await page.bringToFront();const tabId=await worker.evaluate(async()=>{const [t]=await chrome.tabs.query({active:true,currentWindow:true});return t.id;});const cdp=await browser.browser().newBrowserCDPSession(),targets=await cdp.send('Target.getTargets',{filter:[{type:'tab',exclude:false}]});await cdp.send('Extensions.triggerAction',{id,targetId:targets.targetInfos.find(t=>t.url.startsWith('http://127.0.0.1')).targetId});
 await worker.evaluate(tabId=>chrome.scripting.executeScript({target:{tabId},files:['engine.js','adapters.js','moseeker.js','aac.js','beisen.js','submit.js']}),tabId);
 const engine=async(method,arg)=>worker.evaluate(async({tabId,method,arg})=>(await chrome.scripting.executeScript({target:{tabId},func:async(m,a)=>globalThis.__jobFill[m](a),args:[method,arg??null]}))[0].result,{tabId,method,arg});
 const fill=async(index,value)=>{const snap=await engine('scan');const field=snap.fields.find(f=>f.context==='获奖情况'&&f.recordIndex===index&&f.label==='获奖日期');assert(field);const r=await engine('fill',{scanId:snap.scanId,items:[{id:field.id,key:field.key,value}]});console.log(JSON.stringify(r));return r;};
 let r=await fill(0,'2022-05-27');assert.equal(r.filled,1);assert.equal(await page.locator('input.Wdate').filter({visible:true}).nth(0).inputValue(),'2022/05/27');check('真实My97 4.8 Beta3通过焦点事件展开年月菜单并填入准确获奖日');
 assert(await page.evaluate(()=>suppressedCalendarFocus)>0);check('MV3隔离环境中原生focus/blur通知受阻，DOM事件回退仍完成年月选择');
 r=await fill(1,'2023-11-20');assert.equal(r.filled,1);assert.equal(await page.locator('input.Wdate').filter({visible:true}).nth(1).inputValue(),'2023/11/20');assert.equal(await page.locator('input.Wdate').filter({visible:true}).nth(0).inputValue(),'2022/05/27');check('真实日历连续填写两条克隆奖项，正确切换字段且不串日期');
 r=await fill(2,'2024-11');assert.equal(r.filled,0);assert(r.skipped.some(s=>s.includes('完整年月日')));check('真实日历缺少获奖日时留空，未借用当前日期');
 r=await engine('undo');assert.equal(r.restored,1);assert.equal(await page.locator('input.Wdate').filter({visible:true}).nth(1).inputValue(),'');check('真实My97清空按钮撤销最近一次日期填写');
 assert.equal(await page.evaluate(()=>saveCount+submitCount),0);check('真实组件测试未保存或提交任何记录');
 fs.writeFileSync(artifact('real-my97-test-results.json'),JSON.stringify({date:'2026-11-27',extensionVersion:JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'))).version,browser:browser.browser().version(),component:'My97 DatePicker 4.8 Beta3 in MV3 isolated world',checks:passed},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
