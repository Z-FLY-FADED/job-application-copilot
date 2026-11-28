import { FIELD_SELECTOR, isCombo, isRichText, readCombo } from './types.js';
import { recordRoots } from './records.js';
const text = el => (el?.textContent||'').replace(/\s+/g,' ').trim().slice(0,160);
const norm = value => String(value||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const settle=()=>new Promise(resolve=>setTimeout(resolve,120));
function radios(el){return [...el.getRootNode().querySelectorAll('input[type=radio]')].filter(e=>e.name===el.name&&e.form===el.form);}
function radioState(el){const group=radios(el),selected=group.find(e=>e.checked);return selected?JSON.stringify([group.indexOf(selected),selected.value]):'';}
const valueOf=el=>el.type==='radio'?radioState(el):isCombo(el)?readCombo(el):isRichText(el)?el.textContent:el.value;
function labelText(el) {
  if(!el)return '';
  const copy=el.cloneNode(true);copy.querySelectorAll(FIELD_SELECTOR+',button,script,style,[aria-hidden=true]').forEach(node=>node.remove());return text(copy);
}
const visible=el=>!!el?.isConnected && !!el.getClientRects().length && el.ownerDocument.defaultView.getComputedStyle(el).visibility==='visible';
function eligible(el) {
  if(!visible(el) || el.matches(':disabled') || el.closest('[inert],[aria-hidden=true],[aria-disabled=true]') || el.getAttribute('aria-readonly')==='true'&&!isCombo(el)) return false;
  if(el.readOnly && !isCombo(el)) return false;
  if(el.parentElement?.closest('[role=combobox]'))return false;
  if(el.parentElement?.isContentEditable)return false;
  if(el.tagName==='BUTTON'&&el.type!=='button')return false;
  if(el.tagName==='INPUT' && !['text','search','email','tel','url','number','date','month','datetime-local','radio'].includes(el.type)) return false;
  if(el.type==='radio'&&!el.name)return false;
  return el.tagName==='INPUT' || el.tagName==='TEXTAREA' || (el.tagName==='SELECT' && !el.multiple) || isCombo(el) || isRichText(el);
}
const labelledBy=el=>(el?.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>text(el.getRootNode().getElementById?.(id))).filter(Boolean).join(' ');
function semanticLabels(el) {
  const labelled=labelledBy(el);
  const explicit=[...(el.labels||[])].map(labelText);
  // Non-labelable editing hosts still commonly use an explicit label[for].
  if(!el.labels?.length&&el.id)for(const label of el.getRootNode().querySelectorAll('label[for]'))if(label.htmlFor===el.id)explicit.push(labelText(label));
  const belongs=candidate=>{if(!candidate)return null;if(candidate.tagName==='LABEL'&&candidate.htmlFor&&candidate.htmlFor!==el.id)return null;if(candidate.querySelector(FIELD_SELECTOR)&&!candidate.contains(el))return null;return candidate;};
  const fallback=belongs(el.parentElement?.querySelector(':scope > label, :scope > .label, :scope > .form-label'));
  const group=el.closest('.ant-form-item,.el-form-item,.ivu-form-item,.form-group,.form-item,.form-field,.form-floating,.MuiFormControl-root,.v-input,.v-field,.van-field,.question');
  const frameworkLabel=belongs(group?.querySelector('.ant-form-item-label,.el-form-item__label,.ivu-form-item-label,.form-item-label,.MuiFormLabel-root,.v-label,.van-cell__title,.field-label,.question-label,label'));
  const radioGroup=el.type==='radio'?el.closest('[role=radiogroup],fieldset'):null;
  const radioLabel=labelledBy(radioGroup)||radioGroup?.getAttribute('aria-label')||labelText(radioGroup?.querySelector(':scope > legend'));
  const row=el.closest('tr'),definition=el.closest('dd');
  const tableLabel=row&&row.querySelectorAll(FIELD_SELECTOR).length===1?labelText(row.querySelector(':scope > th')||el.closest('td')?.previousElementSibling):'';
  const definitionLabel=definition?.previousElementSibling?.tagName==='DT'?labelText(definition.previousElementSibling):'';
  const previous=el.previousElementSibling;
  const siblingLabel=previous?.matches('label,.label,.field-label,.form-label')?labelText(belongs(previous)):'';
  return [...new Set([radioLabel,...(el.type==='radio'?[]:explicit),labelled,el.getAttribute('aria-label'),el.getAttribute('data-label'),el.getAttribute('data-field-label'),labelText(fallback),labelText(frameworkLabel),tableLabel,definitionLabel,siblingLabel].filter(Boolean).map(x=>x.trim().slice(0,160)))];
}
function identifierLabel(s){return String(s||'').split(/[.\[\]]/).filter(Boolean).pop()?.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ')||'';}
function labels(el){const identifiers=[el.name,el.id,el.getAttribute('data-field-name'),el.getAttribute('data-automation-id'),el.getAttribute('data-testid')];return [...new Set([...semanticLabels(el),el.placeholder,el.getAttribute('aria-placeholder'),...identifiers,...identifiers.map(identifierLabel),el.autocomplete].filter(Boolean).map(x=>x.trim().slice(0,160)))];}
function pathSection(el){
  const groups={education:'教育经历',educations:'教育经历',experience:'工作经历',workexperience:'工作经历',employment:'工作经历',projects:'项目经历',project:'项目经历',awards:'获奖经历',campusroles:'在校职务'};
  const hits=[el.name,el.id,el.getAttribute('data-field-name')].filter(Boolean).map(s=>s.match(/(?:^|\.)(education|educations|experience|workExperience|employment|projects|project|awards|campusRoles)\[(\d+)\](?:\.|\[)/i)).filter(Boolean).map(m=>({context:groups[m[1].toLowerCase()],recordIndex:Number(m[2])}));
  if(!hits.length)return null;
  return hits.some(h=>h.context!==hits[0].context||h.recordIndex!==hits[0].recordIndex)?{context:'',recordIndex:null,recordAmbiguous:true}:hits[0];
}
function section(el) {
  let parent=el.parentElement;const indexed=pathSection(el);
  for(let i=0; parent && i<10; i++,parent=parent.parentElement) {
    const heading=parent.querySelector(':scope > legend, :scope > h2, :scope > h3, :scope > h4, :scope > .section-title, :scope > header > h2, :scope > header > h3');
    const title=text(heading)||labelledBy(parent)||parent.getAttribute('aria-label')||'';
    if(title && !(el.type==='radio'&&parent.matches('fieldset,[role=radiogroup]'))) {
      const count=title.match(/(?:第\s*)?([1-9]\d*)\s*(?:段|条|项|份|[.、：:]|$)/)||title.match(/(?:education|experience|project|award|record)\s*#?\s*([1-9]\d*)/i);
      if(indexed?.recordAmbiguous)return {...indexed,context:title};
      const kind=s=>/教育|学历|education|academic/i.test(s)?'edu':/项目|project/i.test(s)?'project':/奖|荣誉|award|honor/i.test(s)?'award':/在校职务|campusrole/i.test(s)?'campus':/工作|实习|experience|employment|workhistory/i.test(s)?'work':'';
      if(indexed&&kind(title)&&kind(title)!==kind(indexed.context))return {context:title,recordIndex:null,recordAmbiguous:true};
      const repeats=!count&&!indexed&&kind(title)?recordRoots(parent):[];
      const ordinal=repeats.findIndex(r=>r.contains(el));
      return {context:title,recordIndex:count?Number(count[1])-1:indexed?.recordIndex??(ordinal>=0?ordinal:null)};
    }
  }
  return indexed||{context:'',recordIndex:null};
}
function identity(el){return JSON.stringify([el.tagName,el.type,el.id,el.name,labels(el),section(el),...(isCombo(el)||isRichText(el)?[el.getAttribute('role'),el.getAttribute('aria-controls'),el.getAttribute('aria-owns'),el.getAttribute('contenteditable')]:[]),...(el.type==='radio'?[radios(el).map(e=>[e.value,[...(e.labels||[])].map(labelText),e.disabled])]:[])]);}
function emit(el,value){const win=el.ownerDocument.defaultView;el.dispatchEvent(new win.InputEvent('input',{bubbles:true,composed:true,inputType:'insertText',data:value}));el.dispatchEvent(new win.Event('change',{bubbles:true,composed:true}));el.dispatchEvent(new win.FocusEvent('blur',{bubbles:false}));}
function assign(el,value) {
  if(isRichText(el)){el.textContent=value;emit(el,value);return;}
  const win=el.ownerDocument.defaultView;
  const proto=el.tagName==='SELECT'?win.HTMLSelectElement.prototype:el.tagName==='TEXTAREA'?win.HTMLTextAreaElement.prototype:win.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);
  el.dispatchEvent(new win.Event('input',{bubbles:true,composed:true}));
  el.dispatchEvent(new win.Event('change',{bubbles:true,composed:true}));
  el.dispatchEvent(new win.FocusEvent('blur',{bubbles:false}));
}

export { text, norm, settle, radios, radioState, valueOf, labelText, eligible, semanticLabels, labels, section, identity, assign, emit, visible };
