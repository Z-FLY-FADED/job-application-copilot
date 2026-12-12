import { CONTENT_SCRIPTS } from '../shared/config.js';
import {loadProfile,entries,suggest,profileCounts,groups} from '../shared/schema.js';
import {formatDate} from '../content/core/dates.js';
const $=id=>document.getElementById(id);
let tabId, snapshot, all=[], mappings=[], busy=false,submission=null,filling=false;
const recordKeys=new Set(groups.map(({key})=>key));
const message=(value,error=false)=>{$('status').textContent=value;$('status').classList.toggle('error',error);};
function buttons() {
  $('scan').disabled=busy; $('fill').disabled=busy||!snapshot||!document.querySelector('#fields select[data-id] option:checked[value]:not([value=""])')&&!(snapshot.canPrepare&&all.some(e=>recordKeys.has(e.key.split('.')[0])&&e.value.trim()));
  $('undo').disabled=busy||!snapshot?.canUndo;
  $('forget').disabled=busy||!snapshot;
  $('prepare').disabled=busy||!snapshot?.canPrepare;
  $('check-submit').disabled=busy;
  $('submit-current').disabled=busy||!submission?.ready;
  $('stop').disabled=!filling;
}
function updateSummary(){if(!snapshot)return;const choices=[...document.querySelectorAll('#fields select[data-id]')];const matched=choices.filter(s=>s.value).length,required=snapshot.fields.filter(f=>f.required&&!f.filled).length,invalid=snapshot.fields.filter(f=>f.invalid&&f.filled).length;$('scan-summary').textContent=`识别 ${snapshot.fields.length} 项 · 已匹配 ${matched} 项 · 已标明必填待补 ${required} 项${invalid?` · 网页提示无效 ${invalid} 项`:''}`;}
async function run(action) {if(busy)return;busy=true;buttons();try{await action();}catch(e){message(friendly(e),true);}finally{busy=false;buttons();}}
function friendly(e) {const text=String(e.message||e);return /Cannot access|Cannot read|Missing host|extensions gallery|chrome:\/\/|edge:\/\/|Frame with ID|No tab with id/i.test(text)?'无法访问此页面。请切换到招聘网站的申请表，再点击插件；本地文件需在扩展详情开启“允许访问文件网址”。':text;}
async function engine(method,payload) {
  const results=await chrome.scripting.executeScript({target:{tabId},func:async(name,arg)=>{try{if(!globalThis.__jobFill)throw new Error('页面已刷新，请重新识别');return {ok:true,value:await globalThis.__jobFill[name](arg)};}catch(e){return {ok:false,message:e.message};}},args:[method,payload??null]});
  if(!results[0]?.result) throw new Error('页面没有返回结果，请重新识别');
  if(!results[0].result.ok)throw new Error(results[0].result.message);
  return results[0].result.value;
}
function render(saved) {
  document.body.classList.add('has-scan');
  $('fields').replaceChildren();
  const guesses=snapshot.fields.map(field=>suggest(field,all));
  // Repeated unnumbered sections are ambiguous. Ask the user to choose the correct record.
  const duplicates=new Set(guesses.filter((key,i)=>key&&snapshot.fields[i].recordIndex==null&&!key.startsWith('basic.')&&!key.startsWith('aggregate.')&&guesses.findIndex((other,j)=>other===key&&snapshot.fields[j].recordIndex==null)!==i));
  snapshot.fields.forEach((field,i)=>{
    const card=document.createElement('div');card.className='field';
    const title=document.createElement('strong');title.textContent=field.label;
    const note=document.createElement('div');note.className='muted';note.textContent=[field.context,field.recordIndex!=null?`第 ${field.recordIndex+1} 条`:'',field.required?'必填':'',field.invalid&&field.filled?'网页提示无效':'',field.filled?'已有内容 · 默认保留':'空白字段',field.type==='select-one'?'原生下拉框':['custom-select','aria-combobox'].includes(field.kind)?'自定义下拉':field.kind==='rich-text'?'富文本':field.kind==='split-date'?'拆分年月':field.kind==='ongoing'?'至今状态':''].filter(Boolean).join(' · ');
    const select=document.createElement('select');select.dataset.id=field.id;select.setAttribute('aria-label',`${field.label} 对应的资料`);
    select.add(new Option('— 不填写 / 手动选择对应资料 —',''));
    for(const entry of all.filter(e=>e.value.trim())) select.add(new Option(entry.label,entry.key));
    const remembered=saved?.find(([key])=>key===field.key);
    select.value=remembered?remembered[1]:(duplicates.has(guesses[i])?'':guesses[i]);
    const preview=document.createElement('div');preview.className='preview';
    const update=()=>{const value=all.find(e=>e.key===select.value)?.value;let shown=value;if(value&&field.dateFormat)try{shown=formatDate(value,field.dateFormat);}catch{shown=value+'（日期精度不足或无效）';}preview.textContent=shown||'未匹配，可从上方选择资料';buttons();updateSummary();};
    select.addEventListener('change',update);update();card.append(title,note,select,preview);$('fields').append(card);
  });
  updateSummary();
}
async function scan() {
  snapshot=null;submission=null; $('fields').replaceChildren();$('scan-summary').textContent='';
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab?.id;
  if(!tabId)throw new Error('没有找到当前网页');
  all=entries(await loadProfile());
  $('profile-info').textContent=`已保存 ${all.filter(e=>e.value.trim()).length} 项资料`;
  await chrome.scripting.executeScript({target:{tabId},files:CONTENT_SCRIPTS});
  snapshot=await engine('scan');
  $('site').textContent=new URL(snapshot.url).hostname||'本地测试页面';
  mappings=(await chrome.storage.local.get('mappings')).mappings||[];
  render(mappings.find(m=>m.scope===snapshot.scope)?.pairs);
  const warnings=[];
  if(snapshot.adapter==='Moka')warnings.push('已识别 Moka：支持真实选项选择、拆分年月和多段经历。可先“补齐经历表格”；联动产生新字段后再次识别。');
  if(snapshot.adapter==='北森 / 智招聘')warnings.push(snapshot.phoenix?'已识别北森／智招聘：请选择与岗位对应的地点，核对经历和日期。需要完整日期的字段请补齐年月日；简历附件请在网页上传。':'已识别北森／智招聘：按控件要求填写年月或年月日；填写后请核对并在网页保存各条记录。工作与实习分栏时，类型明确的资料才自动匹配。');
  if(snapshot.canPrepare)warnings.push('填入时会先尝试补齐项目、奖项等经历表格。也可先点击“补齐经历表格”核对；逐条保存或弹窗模式会提示继续处理。');
  if(!all.some(e=>e.value.trim())) warnings.push('请先点击“编辑资料”保存你的求职信息。');
  if(!snapshot.fields.length) warnings.push('没有发现可填写字段。请展开申请表后重试；自定义下拉框暂需手动选择。');
  if(snapshot.blockedFrames)warnings.push(`有 ${snapshot.blockedFrames} 个内嵌页面无法访问或尚未就绪，可将表单单独打开后重试。`);
  if(snapshot.truncated)warnings.push('页面字段较多，本次最多预览 300 项。');
  message(warnings.join('\n')||'已准备好。确认下方对应关系后，点击“填入”。');
}
$('edit').onclick=()=>chrome.runtime.openOptionsPage();
$('scan').onclick=()=>run(scan);
$('check-submit').onclick=()=>run(async()=>{
  submission=null;await scan();submission=await engine('checkSubmission');
  $('submit-current').textContent=submission.action;
  message(submission.ready?`${submission.platform}：已检查当前必填项和协议状态。请核对网页后点击“${submission.action}”。`:`仍需在网页处理：\n${submission.issues.slice(0,8).join('\n')}`,!submission.ready);
});
$('submit-current').onclick=()=>run(async()=>{
  if(!submission?.ready)return;const current=submission;submission=null;
  const result=await engine('submit',{token:current.token});message(result.message);
});
$('prepare').onclick=()=>run(async()=>{let result;filling=true;buttons();try{result=await engine('prepare',profileCounts(await loadProfile()));}finally{filling=false;buttons();}await scan();message(`${result.cancelled?'已停止。':''}已添加 ${result.added} 段表格，请核对匹配后填写。${result.skipped?.length?'\n'+result.skipped.join('\n'):''}`);});
$('fill').onclick=()=>run(async()=>{
  submission=null;
  if(!snapshot)return;
  let preparation=null;
  if(snapshot.canPrepare){
    const selected=[...document.querySelectorAll('#fields select[data-id]')].map(s=>[snapshot.fields.find(f=>f.id===s.dataset.id).key,s.value]);
    message('正在补齐项目和奖项等经历表格…');filling=true;buttons();
    try{preparation=await engine('prepare',profileCounts(await loadProfile()));}catch(error){preparation={added:0,skipped:[friendly(error)]};}finally{filling=false;buttons();}
    if(preparation.cancelled){await scan();message(`已停止，已添加 ${preparation.added} 段表格。`);return;}
    if(preparation.requiresReview){await scan();render(selected);message(preparation.skipped.join('\n'));return;}
    if(preparation.added||preparation.skipped?.length){await scan();render(selected);}
  }
  const pairs=[...document.querySelectorAll('#fields select')].map(select=>[snapshot.fields.find(f=>f.id===select.dataset.id),select.value]);
  const items=pairs.filter(([,key])=>key).map(([field,key])=>({id:field.id,key:field.key,value:all.find(e=>e.key===key)?.value||''}));
  message('正在选择网页控件并核对结果，请保持页面打开…');
  let result;filling=true;buttons();
  try{result=await engine('fill',{scanId:snapshot.scanId,overwrite:$('overwrite').checked,items});}finally{filling=false;buttons();}
  snapshot.canUndo=result.canUndo;
  let storageError='';
  if($('remember').checked) {
    try {
      const updated=mappings.filter(m=>m.scope!==snapshot.scope);
      updated.push({scope:snapshot.scope,pairs:pairs.map(([field,key])=>[field.key,key])});
      await chrome.storage.local.set({mappings:updated.slice(-50)});mappings=updated.slice(-50);
    }catch{storageError='\n字段对应关系未保存成功。';}
  }
  const fresh=await engine('scan');snapshot=fresh;
  const chosen=pairs.map(([f,key])=>[f.key,key]);render(chosen);
  message(`${preparation?.added?`已添加 ${preparation.added} 段表格。`:''}${result.cancelled?'已停止。':''}已填入 ${result.filled} 项。请在网页中检查结果。${preparation?.skipped?.length?'\n'+preparation.skipped.join('\n'):''}${result.newFields?'\n网页新增或重建了表单控件，预览已更新，请继续核对。':''}${result.skipped.length?'\n未填入 '+result.skipped.length+' 项：\n'+result.skipped.slice(0,8).join('\n'):''}${storageError}`);
});
$('stop').onclick=async()=>{try{$('stop').disabled=true;const result=await engine('cancel');message(result.requested?'正在停止，将保留已经填写的内容…':'当前没有正在进行的填写');}catch(e){message(friendly(e),true);}};
$('undo').onclick=()=>run(async()=>{
  const result=await engine('undo');await scan();
  message(`已恢复 ${result.restored} 项。${result.skipped?`另有 ${result.skipped} 项已变化或控件不支持清空，请在网页手动检查。`:''}`);
});
$('forget').onclick=()=>run(async()=>{
  mappings=mappings.filter(m=>m.scope!==snapshot.scope);await chrome.storage.local.set({mappings});render();message('已清除此页面的记忆，可重新选择对应资料。');
});
run(async()=>{all=entries(await loadProfile());$('profile-info').textContent=`已保存 ${all.filter(e=>e.value.trim()).length} 项资料`;
  if(!all.some(e=>e.value.trim()))message('首次使用：请先点击“编辑资料”，填写并保存你的简历资料。');
});
