import { beisenRecord, beisenSections } from './beisen-dom.js';
import { withBeisenPhoenix } from './beisen-phoenix.js';
import { assign, visible, norm } from '../core/dom.js';
import { markWritten, clearWritten } from '../core/feedback.js';
import { VERSION } from '../../shared/config.js';
import { formattedDate } from '../core/dates.js';

(() => {
  const fallback=globalThis.__jobFill;
  if(!fallback||fallback.beisenVersion===VERSION)return;
  const roots=()=>[...document.querySelectorAll('.form_container[id^="RecruitmentPortal."]')].filter(r=>beisenRecord(r)&&visible(r));
  const supported=()=>roots().length>0;
  const pause=()=>new Promise(r=>setTimeout(r,40));
  async function until(fn){const end=Date.now()+2200;while(Date.now()<end){const v=fn();if(v)return v;await pause();}throw new Error('网页未确认控件结果，请手动检查');}
  const text=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
  const label=el=>text(el.closest('li')?.querySelector(':scope > label')).replace(/[：:*\s]+$/g,'');
  const blocked=e=>!visible(e)||e.matches(':disabled')||!!e.closest('[inert],[aria-hidden=true],[aria-disabled=true]');
  const groupOf=root=>root.id.slice('RecruitmentPortal.'.length);
  const member=(root,suffix)=>[...root.querySelectorAll('input,select,textarea')].find(e=>visible(e)&&e.name.endsWith('_'+suffix));
  const names={AwardName:'奖项',AwardLevel:'获奖级别',CompanyName:'单位名称',PracticeCompanyName:'单位名称',JobTitle:'职位名称',JobDuty:'工作职责',PracticeContent:'实习内容',ProjectName:'项目名称',ProjectDescribe:'项目描述',SchoolName:'学校名称',CollegeName:'学院名称',MajorName:'专业名称',EducationLevel:'学历'};
  function describe(el){
    const root=beisenRecord(el);if(!root||blocked(el))return null;
    const group=groupOf(root),suffix=el.name?.replace(/^RecruitmentPortal[A-Za-z]+_/,''),base=label(el);
    if(!base&&!suffix)return null;
    const recordIndex=roots().filter(r=>r.id===root.id).indexOf(root),context=beisenSections[group];
    const anchorField={Awards:['AwardName','name'],Project:['ProjectName','name'],Education:['SchoolName','school'],Experience:['CompanyName','company'],PracticeExp:['PracticeCompanyName','company']}[group];
    const anchor=member(root,anchorField[0]);
    const shared={root,group,context,recordIndex,row:el.closest('li'),recordAnchor:anchor?.value?.trim()?{field:anchorField[1],value:anchor.value}:undefined};
    if(group==='Experience'||group==='PracticeExp')Object.assign(shared,{experienceCategory:group==='PracticeExp'?'internship':'employment',experienceSplit:roots().some(r=>groupOf(r)==='Experience')&&roots().some(r=>groupOf(r)==='PracticeExp')});
    const split=suffix?.match(/^((?:Practice)?(?:Start|End)Date)_(Year|Month)$/);
    if(split){
      if(split[2]!=='Year'||el.tagName!=='SELECT')return null;
      const month=member(root,split[1]+'_Month');if(!month||month.tagName!=='SELECT'||blocked(month))return null;
      const end=split[1].includes('End');return {...shared,kind:'split-date',label:end?'结束时间':'开始时间',month,ongoing:end?member(root,split[1]+'_ToNow'):null};
    }
    if(el.type==='checkbox')return /EndDate_ToNow$/.test(suffix)&&/^至今$/.test(text(el.closest('label'))||text(el.parentElement))?{...shared,kind:'ongoing',label:'至今'}:null;
    if(!['text','textarea','select-one','email','tel','number','date','month'].includes(el.type))return null;
    if(el.readOnly){
      if(group!=='Awards'||base!=='获奖日期'||!el.matches('input.Wdate'))return null;
      return {...shared,kind:'my97-date',label:'获奖日期'};
    }
    // ProjectAchievement is separate evidence; the combined project description is not duplicated into it.
    return {...shared,autoMatch:suffix==='ProjectAchievement'?false:undefined,kind:el.tagName==='SELECT'?'native-select':'text',label:names[suffix]||base||suffix};
  }
  const read=f=>f.d.kind==='split-date'?JSON.stringify([f.el.value,f.d.month.value]):f.d.kind==='ongoing'?String(f.el.checked):f.el.value;
  const keyOf=(el,d)=>JSON.stringify([d.root.id,d.recordIndex,d.label,d.kind,el.name,el.id,el.type,d.month?.name]);
  const same=(f)=>{const d=describe(f.el);return !!d&&keyOf(f.el,d)===f.key&&(d.kind!=='split-date'||d.month===f.d.month);};
  let nodes=new Map(),scanId='',url='',history=[],historyUrl='',genericUndo=false;
  function scan(){
    if(!supported())return fallback.scan();
    const snap=fallback.scan();nodes=new Map();scanId=snap.scanId;url=snap.url;
    document.documentElement.setAttribute('data-jobfill-beisen-version',VERSION);
    for(const el of document.querySelectorAll('.form_container input,.form_container textarea,.form_container select')){
      const d=describe(el);if(!d)continue;if(snap.fields.length>=300){snap.truncated=true;break;}
      const id='beisen-'+nodes.size,key=keyOf(el,d),f={el,d,key};f.original=read(f);nodes.set(id,f);
      snap.fields.push({id,key,label:d.label,labels:[d.label],semanticLabels:[d.label],context:d.context,recordIndex:d.recordIndex,recordAnchor:d.recordAnchor,experienceCategory:d.experienceCategory,experienceSplit:d.experienceSplit,autoMatch:d.autoMatch,kind:d.kind,type:d.kind==='native-select'?'select-one':d.kind==='text'?el.type:d.kind,filled:d.kind==='split-date'?!!(el.value||d.month.value):!!f.original&&f.original!=='false',required:el.required,options:el.tagName==='SELECT'&&d.kind==='native-select'?[...el.options].filter(o=>!o.disabled).map(o=>({label:o.label,value:o.value})):[]});
    }
    return {...snap,adapter:'北森 / 智招聘',canUndo:history.length>0||snap.canUndo};
  }
  function option(el,wanted){
    const hits=[...el.options].filter(o=>!o.disabled&&!o.parentElement?.disabled&&(norm(o.label)===norm(wanted)||o.value===wanted));
    if(hits.length!==1)throw new Error('没有唯一可选项，请在网页选择');return hits[0].value;
  }
  function monthParts(value){
    const m=value.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?$/);
    if(!m||+m[2]<1||+m[2]>12)throw new Error('需要明确年月，不补造月份');
    if(m[3]&&new Date(Date.UTC(+m[1],+m[2]-1,+m[3])).getUTCMonth()!==+m[2]-1)throw new Error('日期无效');
    return m.slice(1).map(Number);
  }
  function formatFor(el){
    const sources=[el.getAttribute('onfocus')||'',el.getAttribute('onclick')||''];
    // Added records clone the original handlers but append digits to the UUID.
    // Match only that UUID's click bindings, never a neighboring field's format.
    const base=el.id.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\d*$/i)?.[1]?.toLowerCase();
    for(const script of document.scripts){
      const code=script.textContent;
      for(const match of code.matchAll(/["']#([^"']+)["']/g)){
        const bound=match[1],same=bound===el.id||base&&bound.toLowerCase().startsWith(base)&&/^\d*$/.test(bound.slice(36));
        if(!same)continue;
        const tail=code.slice(match.index+match[0].length,match.index+match[0].length+600);
        if(/^\s*\)\s*\.click\s*\(\s*function\s*\([^)]*\)\s*\{/.test(tail))sources.push(tail.split('});')[0]);
      }
    }
    const formats=[...new Set(sources.map(s=>s.match(/dateFmt\s*:\s*['"]([^'"]+)['"]/)?.[1]).filter(Boolean))];
    if(formats.length!==1||!/^yyyy([/.-])MM(?:\1dd)?$/.test(formats[0]))throw new Error('日期格式未知，请手动选择日期');return formats[0];
  }
  function dateTarget(el,value){
    const format=formatFor(el),parts=monthParts(value);
    if(format.includes('dd')&&!parts[2])throw new Error('网站要求完整年月日；资料只有年月，请补充准确获奖日');
    return format.replace('yyyy',String(parts[0])).replace('MM',String(parts[1]).padStart(2,'0')).replace('dd',String(parts[2]).padStart(2,'0'));
  }
  const close=f=>{const label=f.d.row?.querySelector(':scope > label');if(label)mouse(label);};
  function mouse(el){const win=el.ownerDocument.defaultView;el.dispatchEvent(new win.MouseEvent('mousedown',{bubbles:true,cancelable:true}));el.dispatchEvent(new win.MouseEvent('mouseup',{bubbles:true,cancelable:true}));el.click();}
  function focusMenu(input,menu){
    input.focus();input.click();
    // An Edge toolbar popup can suppress native focus notifications in the page.
    // Dispatch the control's DOM event when its menu stayed closed.
    if(!visible(menu))input.dispatchEvent(new input.ownerDocument.defaultView.FocusEvent('focus'));
  }
  const commitMenu=input=>input.dispatchEvent(new input.ownerDocument.defaultView.FocusEvent('blur'));
  async function calendar(f,wanted){
    let stage='打开日历';close(f);f.el.click();
    try{
      const doc=await until(()=>{
        const matches=[];for(const frame of document.querySelectorAll('iframe'))if(visible(frame)){try{const d=frame.contentDocument;if(d?.querySelector('.WdateDiv'))matches.push(d);}catch{}}
        if(matches.length>1)throw new Error('多个日历无法确定归属');return matches[0];
      });
      if(!wanted){const clear=doc.getElementById('dpClearInput');if(!clear||blocked(clear))throw new Error('日历没有清空入口');clear.click();}
      else{
        const [year,month,day]=monthParts(wanted);
        const yearInput=doc.querySelector('#dpTitle .YMenu + input'),monthInput=doc.querySelector('#dpTitle .MMenu + input');
        if(!yearInput||!monthInput)throw new Error('未知日历结构');stage='选择年份';focusMenu(yearInput,doc.querySelector('.YMenu'));
        let chosen=false;
        for(let n=0;n<25;n++){
          const menu=await until(()=>{const e=doc.querySelector('.YMenu');return visible(e)?e:null;});
          const cells=[...menu.querySelectorAll('td[onmousedown]')].filter(e=>/^\d{4}$/.test(text(e)));
          const match=cells.filter(e=>text(e)===String(year));
          if(match.length===1){mouse(match[0]);commitMenu(yearInput);chosen=true;break;}
          const years=cells.map(e=>Number(text(e)));if(!years.length)throw new Error('年份菜单为空');
          const next=[...menu.querySelectorAll('td[onmousedown]')].find(e=>text(e)===(year<Math.min(...years)?'←':'→'));
          if(!next)throw new Error('年份无法切换');const before=menu.textContent;mouse(next);await until(()=>doc.querySelector('.YMenu')?.textContent!==before);
        }
        if(!chosen)throw new Error('年份超出自动选择范围');
        stage='选择月份';const currentMonth=doc.querySelector('#dpTitle .MMenu + input');if(!currentMonth)throw new Error('月份控件已变化');focusMenu(currentMonth,doc.querySelector('.MMenu'));const menu=await until(()=>{const e=doc.querySelector('.MMenu');return visible(e)?e:null;});
        const hits=[...menu.querySelectorAll('td[onmousedown]')].filter(e=>Number(e.getAttribute('onmousedown')?.match(/\.MI\.value\s*=\s*(\d+)/)?.[1])===month);
        if(hits.length!==1)throw new Error('月份未唯一匹配');mouse(hits[0]);commitMenu(currentMonth);
        if(day){
          stage='选择日期';const days=await until(()=>{const list=[...doc.querySelectorAll('.WdayTable td[onclick]')].filter(e=>{const m=e.getAttribute('onclick')?.match(/^day_Click\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\);?$/);return m&&+m[1]===year&&+m[2]===month&&+m[3]===day;});return list.length?list:null;});
          if(days.length!==1||/invalid|disabled/i.test(days[0].className)||days[0].getAttribute('aria-disabled')==='true')throw new Error('日期不可选或不唯一');days[0].click();
        }else if(f.el.value!==wanted){
          // Month-only My97 modes may update on selection or require their own OK control.
          stage='确认月份';const ok=doc.getElementById('dpOkInput');if(!ok||blocked(ok))throw new Error('月份日历未提供确认入口');ok.click();
        }
      }
      stage='确认日期值';await until(()=>f.el.value===wanted);
    }catch(error){throw new Error(stage+'：'+error.message);}finally{close(f);}
  }
  async function write(f,wanted,restore=false){
    const {el,d}=f;
    if(d.kind==='split-date'){
      if(d.ongoing?.checked)throw new Error('结束时间处于至今，请先确认至今状态');
      const [year,month]=restore?JSON.parse(wanted):monthParts(wanted).slice(0,2).map(String);
      const y=option(el,year),m=option(d.month,month),before=[el.value,d.month.value];
      try{assign(el,y);await pause();if(blocked(d.month))throw new Error('月份控件已变化');assign(d.month,option(d.month,m));await until(()=>el.value===y&&d.month.value===m);}
      catch(error){try{assign(el,before[0]);assign(d.month,before[1]);}catch{}throw error;}
    }else if(d.kind==='my97-date')await calendar(f,wanted);
    else if(d.kind==='ongoing'){if(!['true','false'].includes(wanted))throw new Error('至今状态不明确');if(String(el.checked)!==wanted)el.click();await until(()=>String(el.checked)===wanted);}
    else if(d.kind==='native-select'){
      let target=wanted;if(d.label==='获奖级别')target=({'校级':'院校级','院级':'院校级','市级':'县市级','省级':'省区级'})[wanted]||wanted;
      const value=restore?wanted:option(el,target);if(restore)option(el,value);assign(el,value);await until(()=>el.value===value);
    }else{if(el.maxLength>0&&wanted.length>el.maxLength)throw new Error('内容超出长度限制');assign(el,wanted);await until(()=>el.value===wanted);}
  }
  async function fill(request){
    if(!supported())return fallback.fill(request);
    if(request.scanId!==scanId||location.href!==url)throw new Error('页面已变化，请重新识别');
    const generic=request.items.filter(i=>!i.id.startsWith('beisen-'));
    const result=await fallback.fill({...request,items:generic});genericUndo=result.canUndo;
    const changes=[],items=request.items.filter(i=>i.id.startsWith('beisen-')).slice(0,300);
    // Explicitly clearing ongoing comes first; selecting ongoing comes after date pairs.
    items.sort((a,b)=>(nodes.get(a.id)?.d.kind==='ongoing'?(a.value==='false'?-1:1):0)-(nodes.get(b.id)?.d.kind==='ongoing'?(b.value==='false'?-1:1):0));
    for(const item of items){if(request.operation?.cancelled)break;const f=nodes.get(item.id);
      try{
        if(!f||item.key!==f.key||!same(f)||location.href!==url)throw new Error('字段含义或位置已变化，请重新识别');
        if(read(f)!==f.original)throw new Error('预览后已修改，请重新识别');
        if(!request.overwrite&&(f.d.kind==='split-date'?JSON.parse(f.original).some(Boolean):f.original&&f.original!=='false'))throw new Error('保留已有内容');
        if(typeof item.value!=='string'||!item.value.trim())continue;
        const wanted=f.d.kind==='my97-date'?dateTarget(f.el,item.value):f.d.kind==='text'?formattedDate(f.el,item.value):item.value;
        if(read(f)===wanted)continue;await write(f,wanted);f.el.removeAttribute('data-jobfill-error');markWritten(f.el);if(f.d.month)markWritten(f.d.month);result.filled++;
      }catch(error){if(f?.d.kind==='my97-date')f.el.setAttribute('data-jobfill-error',error.message);result.skipped.push(`${f?.d.label||'字段'}${f?'（第'+(f.d.recordIndex+1)+'条）':''}：${error.message}`);}
      finally{if(f&&read(f)!==f.original)changes.push({f,before:f.original,after:read(f)});}
    }
    if(changes.length){history=changes;historyUrl=url;}const priority=s=>/保留已有内容/.test(s)?2:/资料只有年月|需要明确年月/.test(s)?1:0;result.skipped.sort((a,b)=>priority(a)-priority(b));return {...result,canUndo:history.length>0||genericUndo};
  }
  async function undo(){
    if(!supported())return fallback.undo();
    let restored=0,skipped=0;
    for(const {f,before,after} of [...history].reverse())try{
      if(location.href!==historyUrl||!same(f)||read(f)!==after)throw new Error('字段已变化');
      await write(f,before,true);if(read(f)!==before)throw new Error('恢复未被确认');clearWritten(f.el);if(f.d.month)clearWritten(f.d.month);restored++;
    }catch{skipped++;}history=[];
    if(genericUndo){const r=await fallback.undo();restored+=r.restored;skipped+=r.skipped;genericUndo=false;}
    return {restored,skipped};
  }
  globalThis.__jobFill=withBeisenPhoenix({...fallback,scan,fill,undo,beisenVersion:VERSION});
})();
