import { beisenPhoenixSections } from '../adapters/beisen-dom.js';

const FIELD='input:not([type=hidden]):not([type=button]):not([type=submit]),textarea,select,[role=combobox],[contenteditable=true]';
const RECORD='.form_container[id^="RecruitmentPortal."],[data-record],.record,.repeat-item,.experience-item,.project-item,.award-item,.Ve-RepeatPanel__block,.resumeEditForm-item';
const HEADING='h2,h3,h4,legend,.section-title,.resume-section-title';
const names={education:['教育经历','教育背景','education','education background'],experience:['工作经历','工作经验','实习经历','work experience','employment history'],projects:['项目经历','项目经验','projects','project experience'],awards:['获奖情况','获奖经历','奖项','荣誉奖励','awards','honors','honours'],campusRoles:['在校职务','校园任职','campus roles','student leadership']};
const phoenixNames={internships:['实习经历'],employment:['工作经历'],campusPractices:['在校实践'],languages:['语言能力']};
const text=e=>(e?.innerText||e?.textContent||'').replace(/\s+/g,' ').trim();
const norm=s=>String(s).toLowerCase().replace(/[\s：:*+＋()（）\d]/g,'');
const visible=e=>!!e?.isConnected&&!!e.getClientRects().length&&e.ownerDocument.defaultView.getComputedStyle(e).visibility==='visible'&&!e.closest('[hidden],[inert],[aria-hidden=true]');
const groupOf=heading=>{const title=text(heading);if(/\d+\s*(?:条|段|项)?$/.test(title))return undefined;return Object.keys(names).find(k=>names[k].some(n=>norm(title)===norm(n)));};
export function recordRoots(container){
  const explicit=[...(container.matches?.(RECORD)?[container]:[]),...container.querySelectorAll(RECORD)].filter(visible);
  if(explicit.length)return explicit.filter(e=>!explicit.some(other=>other!==e&&e.contains(other)));
  // Each form is a record only when it does not span several named resume sections.
  const forms=[...(container.matches?.('form')?[container]:[]),...container.querySelectorAll('form')].filter(e=>visible(e)&&e.querySelector(FIELD)&&[...e.querySelectorAll(HEADING)].filter(groupOf).length<=1);
  if(forms.length)return forms;
  return [];
}
function allNodes(plan,selector){return [...new Set(plan.parts.flatMap(p=>[...(p.matches?.(selector)?[p]:[]),...p.querySelectorAll(selector)]))];}
function records(plan){
  if(plan.phoenix)return plan.records.filter(visible);
  const found=[...new Set(plan.parts.flatMap(recordRoots))];
  if(found.length)return found;
  // A single unwrapped editable block still counts, so it is not duplicated.
  const fields=allNodes(plan,FIELD).filter(visible);return fields.length?[fields[0].closest('form')||plan.parts.find(p=>p.contains(fields[0]))]:[];
}
function addButtons(plan,includeDisabled=false){
  const candidates=plan.phoenix?plan.buttons:allNodes(plan,'button,a,[role=button],input[type=button]');
  return candidates.filter(e=>{
    if(!visible(e)||!includeDisabled&&(e.matches(':disabled')||e.closest('[aria-disabled=true],.disabled')))return false;
    if(e.tagName==='BUTTON'&&e.form&&e.type==='submit')return false;
    if(e.tagName==='A'&&e.getAttribute('href')&&!/^(?:#|javascript:\s*(?:void\s*\(\s*0\s*\)|;))/i.test(e.getAttribute('href')))return false;
    if(plan.phoenix)return true;
    const label=(e.getAttribute('aria-label')||text(e)||e.value||'').replace(/^[+＋\s]+/,'').trim();
    if(/保存|提交|删除|取消|上传|save|submit|delete|remove|upload/i.test(label))return false;
    const named=/项目|project/i.test(label)?'projects':/奖项|获奖|award|honou?r/i.test(label)?'awards':/教育|education/i.test(label)?'education':/工作|实习|work experience/i.test(label)?'experience':/在校职务|campus role/i.test(label)?'campusRoles':null;
    if(named&&named!==plan.key)return false;
    return /^(?:继续添加|添加(?:一条|项目(?:经历)?|奖项|获奖(?:经历)?|教育经历|工作经历|实习经历|在校职务)?|新增(?:项目(?:经历)?|奖项|获奖(?:经历)?|教育经历|工作经历|实习经历|在校职务)?|add(?: another| more| new)?(?: project(?: experience)?| award| honor| honour| education| work experience| record)?)$/i.test(label);
  });
}
export function recordSections(root=document){
  const plans=[];
  for(const heading of [...root.querySelectorAll(HEADING)].filter(visible)){
    const key=groupOf(heading);if(!key)continue;
    let container=heading.parentElement,scoped=null;
    for(let n=0;container&&n<5;n++,container=container.parentElement){
      const other=[...container.querySelectorAll(HEADING)].filter(h=>visible(h)&&groupOf(h)&&h!==heading);
      if(other.length)break;
      const plan={key,title:text(heading),parts:[container]};
      if(addButtons(plan,true).length){scoped=plan;break;}
    }
    if(!scoped){
      // Old portals place headings, record forms and "continue adding" links as siblings.
      const parts=[];let node=heading.nextElementSibling;
      while(node&&!node.matches(HEADING)&&![...node.querySelectorAll(HEADING)].some(groupOf)){parts.push(node);node=node.nextElementSibling;}
      scoped={key,title:text(heading),parts};
    }
    if(scoped.parts.length)plans.push(scoped);
  }
  return plans.concat(beisenPhoenixSections(root).filter(plan=>plan.key));
}
export function hasRecordDialog(){return [...document.querySelectorAll('[role=dialog],dialog')].some(e=>visible(e)&&e.querySelector(FIELD));}
export function canPrepareRecords(){return !hasRecordDialog()&&recordSections().some(p=>addButtons(p).length===1);}
export async function prepareRecords(counts={}){
  let added=0;const skipped=[],url=location.href;
  if(hasRecordDialog())return {added,skipped:['请先填写并保存或关闭当前编辑窗口，再补齐经历表格'],requiresReview:true};
  for(const [key,sectionNames] of Object.entries({...names,...phoenixNames})){
    const desired=Math.min(key==='awards'?80:20,Math.max(0,Math.floor(Number(counts[key])||0)));
    if(!desired||counts.operation?.cancelled)continue;
    let plans=recordSections().filter(p=>p.key===key);
    if(!plans.length)continue;
    if(plans.length!==1){skipped.push(`${sectionNames[0]}添加区块不唯一，请手动选择`);continue;}
    while(!counts.operation?.cancelled){
      if(location.href!==url)throw new Error('页面已变化，停止添加');
      plans=recordSections().filter(p=>p.key===key);if(plans.length!==1){skipped.push(`${sectionNames[0]}添加区块已变化`);break;}
      const plan=plans[0],before=records(plan).length;if(before>=desired)break;
      const buttons=addButtons(plan);if(buttons.length!==1){skipped.push(`${plan.title}添加入口不唯一或不可用`);break;}
      const oldDialogs=new Set([...document.querySelectorAll('[role=dialog],dialog')].filter(visible));
      buttons[0].click();let progress=false,modal=false;
      const end=Date.now()+1800;
      while(Date.now()<end&&!counts.operation?.cancelled){
        if(location.href!==url)throw new Error('添加操作改变了页面，请重新识别');
        const fresh=recordSections().filter(p=>p.key===key);
        if(fresh.length===1&&records(fresh[0]).length>before){progress=true;break;}
        modal=[...document.querySelectorAll('[role=dialog],dialog')].some(e=>visible(e)&&!oldDialogs.has(e)&&e.querySelector(FIELD));
        if(modal)break;
        await new Promise(r=>setTimeout(r,40));
      }
      if(progress){added++;continue;}
      skipped.push(modal?`${plan.title}已打开编辑窗口，请核对本条对应资料，填写并保存后再补齐`:`${plan.title}未出现新表格，已停止重复点击`);
      if(modal)return {added,skipped,requiresReview:true,cancelled:!!counts.operation?.cancelled};
      break;
    }
  }
  return {added,skipped,cancelled:!!counts.operation?.cancelled};
}
