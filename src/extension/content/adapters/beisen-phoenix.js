import { beisenPhoenixSections } from './beisen-dom.js';
import { phoenixUsable, readPhoenix, writePhoenix } from './beisen-phoenix-controls.js';
import { eligible, text, visible } from '../core/dom.js';
import { clearWritten, markWritten } from '../core/feedback.js';

const personalDates=new Set(['出生日期','毕业时间','获奖时间','获奖日期']);
const experienceDates=new Set(['开始时间','结束时间','入学时间','离职时间']);
const projectKeys={'项目中职责':'projects.responsibilities','项目成果':'projects.outcome'};

function fieldIn(row,title){
  const label=text(row.querySelector('.form-item__text'));
  const control=row.querySelector('.form-item__control');
  if(!label||!control||/验证码|密码/.test(label))return null;
  const choice=control.querySelector('.phoenix-select');
  const radio=control.querySelector('.phoenix-radio-group');
  if(phoenixUsable(radio))return {row,el:radio,label,kind:'phoenix-radio',type:'radio'};
  if(choice){
    if(!phoenixUsable(choice)||choice.matches('[aria-multiselectable=true],.phoenix-select--multiple'))return null;
    if(label==='生源地')return {row,el:choice,label,kind:'phoenix-area',type:'custom-select'};
    const dateFormat=personalDates.has(label)?'YYYY-MM-DD':experienceDates.has(label)?'YYYY-MM':'';
    if(dateFormat)return {row,el:choice,label,kind:'phoenix-date',type:dateFormat==='YYYY-MM'?'month':'date',dateFormat};
    return {row,el:choice,label,kind:'custom-select',type:'custom-select'};
  }
  const el=control.querySelector('input,textarea,select');
  if(!eligible(el)||!phoenixUsable(el)||el.tagName==='SELECT')return null;
  const kind=title==='教育经历'&&label==='学校名称'&&el.closest('.phoenix-auto-complete-container')?'phoenix-school':'text';
  return {row,el,label,kind,type:el.type,profileKey:title==='项目经历'?projectKeys[label]:undefined};
}

function fieldsIn(sections){
  const fields=[];
  for(const section of sections){
    const records=section.records.filter(record=>visible(record)&&!record.closest('[hidden],[inert],[aria-hidden=true]'));
    for(const [index,record] of records.entries()){
      const current=[...record.querySelectorAll('.form-item--phoenix')].map(row=>fieldIn(row,section.title)).filter(Boolean);
      const ongoing=[...record.querySelectorAll('.phoenix-checkbox')].filter(row=>text(row)==='至今'&&phoenixUsable(row));
      if(ongoing.length===1){
        const el=ongoing[0].querySelector('input[type=checkbox]');
        if(el&&!el.disabled)current.push({row:ongoing[0],el,label:'至今',kind:'ongoing',type:'checkbox'});
      }
      const anchor=section.anchor&&current.find(f=>f.label===section.anchor[0]);
      const ongoingField=current.find(f=>f.kind==='ongoing');
      const endDate=current.find(f=>f.label==='结束时间');
      const occurrences=new Map();
      for(const field of current){
        const recordIndex=section.key?index:null;
        const ordinal=occurrences.get(field.label)||0;
        occurrences.set(field.label,ordinal+1);
        const key=JSON.stringify(['beisen-phoenix',section.title,recordIndex,field.label,field.kind,ordinal]);
        fields.push({...field,key,record,recordIndex,anchor,anchorKey:section.anchor?.[1],ongoingField,endDate,context:section.title,experienceCategory:section.category});
      }
    }
  }
  return fields;
}

const fieldId=id=>id.startsWith('beisen-phoenix-');
const occupied=(field,value)=>field.kind==='ongoing'?value==='true':!!value.trim();
const order=(field,value)=>field?.kind==='ongoing'?(value==='false'?-1:1):0;

export function withBeisenPhoenix(fallback){
  let preview=null,history=null;

  function scan(){
    const snap=fallback.scan(),sections=beisenPhoenixSections();
    preview=null;
    if(!sections.length)return snap;
    const fields=fieldsIn(sections),nodes=new Map(),anchors=new Map(),sectionAnchors=new Map();
    for(const field of fields){
      if(!field.anchorKey)continue;
      if(field.anchor)anchors.set(field.anchor.el,readPhoenix(field.anchor));
      if(!sectionAnchors.has(field.context))sectionAnchors.set(field.context,[]);
      sectionAnchors.get(field.context)[field.recordIndex]=anchors.get(field.anchor?.el)||'';
    }
    preview={scanId:snap.scanId,url:snap.url,nodes,anchors};
    document.documentElement.setAttribute('data-jobfill-beisen-phoenix','true');
    for(const [index,field] of fields.entries()){
      if(snap.fields.length>=300){snap.truncated=true;break;}
      const id=`beisen-phoenix-${index}`,original=readPhoenix(field);
      nodes.set(id,{...field,original});
      const anchor=anchors.get(field.anchor?.el);
      const {key,label,context,recordIndex,kind,type,dateFormat,profileKey,experienceCategory}=field;
      snap.fields.push({
        id,key,label,labels:[label],semanticLabels:[label],context,recordIndex,kind,type,dateFormat,profileKey,experienceCategory,
        experienceSplit:!!experienceCategory,
        recordAnchor:anchor?{field:field.anchorKey,value:anchor}:undefined,
        sectionAnchors:field.anchorKey?{key:field.anchorKey,values:sectionAnchors.get(context)}:undefined,
        filled:occupied(field,original),
        required:field.el.required===true||!!field.row.querySelector('.form-item__required,[aria-required=true]'),
        invalid:field.el.getAttribute('aria-invalid')==='true'||[...field.row.querySelectorAll('.form-item__error,.form-item__message--error')].some(e=>visible(e)&&text(e)),
        options:[]
      });
    }
    return {...snap,adapter:'北森 / 智招聘',phoenix:true,canUndo:history?.url===snap.url||snap.canUndo};
  }

  function current(field,anchors){
    const live=fieldsIn(beisenPhoenixSections()).find(item=>item.key===field.key);
    return live?.el===field.el&&live.record===field.record&&live.anchor?.el===field.anchor?.el&&
      (!field.anchor||readPhoenix(field.anchor)===anchors.get(field.anchor.el));
  }

  async function fill(request){
    if(!preview)return fallback.fill(request);
    const {scanId,url,nodes,anchors}=preview;
    if(request.scanId!==scanId||location.href!==url)throw new Error('页面已变化，请重新识别');
    const other=request.items.filter(i=>!fieldId(i.id));
    const result=await fallback.fill({...request,items:other});
    const changes=[],items=request.items.filter(i=>fieldId(i.id)).slice(0,300);
    items.sort((a,b)=>order(nodes.get(a.id),a.value)-order(nodes.get(b.id),b.value));
    for(const item of items){
      if(request.operation?.cancelled)break;
      if(typeof item.value!=='string'||!item.value.trim())continue;
      const field=nodes.get(item.id);
      let started=false;
      try {
        if(!field||item.key!==field.key||location.href!==url||!current(field,anchors))throw new Error('字段归属或经历记录已变化，请重新识别');
        if(readPhoenix(field)!==field.original)throw new Error('预览后内容已修改，请重新识别');
        if(field.original===item.value)continue;
        if(!request.overwrite&&occupied(field,field.original))throw new Error('保留已有内容');
        if(field.label==='结束时间'&&field.ongoingField?.el.checked)throw new Error('本条记录处于至今，请先在网页核对');
        if(field.kind==='ongoing'&&item.value==='true'&&field.endDate&&readPhoenix(field.endDate))throw new Error('本条已有结束时间，请在网页核对至今状态');
        started=true;
        await writePhoenix(field,item.value.trim(),request.operation);
        if(readPhoenix(field)!==field.original){
          markWritten(field.el);
          result.filled++;
        }
      }catch(error){
        const position=field?.recordIndex==null?'':`（第 ${field.recordIndex+1} 条）`;
        result.skipped.push(`${field?.label||'字段'}${position}：${error.message}`);
      }finally{
        if(started){
          const after=readPhoenix(field);
          if(after!==field.original)changes.push({field,before:field.original,after});
          if(field.anchor?.el===field.el)anchors.set(field.el,after);
        }
      }
    }
    if(changes.length||other.length&&result.canUndo)history={url,changes,anchors:new Map(anchors),generic:!!(other.length&&result.canUndo)};
    const known=new Set([...nodes.values()].map(f=>f.el));
    const newFields=fieldsIn(beisenPhoenixSections()).filter(f=>!known.has(f.el)).length;
    return {...result,canUndo:history?.url===url||result.canUndo,newFields:result.newFields+newFields};
  }

  async function undo(){
    if(!preview||!history||history.url!==location.href)return fallback.undo();
    const transaction=history;
    history=null;
    let restored=0,skipped=0;
    for(const {field,before,after} of [...transaction.changes].reverse()){
      try {
        if(location.href!==transaction.url||!current(field,transaction.anchors)||readPhoenix(field)!==after)throw new Error('字段已变化');
        await writePhoenix(field,before,undefined,{restore:true});
        if(readPhoenix(field)!==before)throw new Error('原值未恢复');
        if(field.anchor?.el===field.el)transaction.anchors.set(field.el,before);
        clearWritten(field.el);
        restored++;
      }catch{skipped++;}
    }
    if(transaction.generic){const result=await fallback.undo();restored+=result.restored;skipped+=result.skipped;}
    return {restored,skipped};
  }

  return {...fallback,scan,fill,undo};
}
