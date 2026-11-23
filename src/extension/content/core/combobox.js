import { readCombo, comboScope } from './types.js';
import { norm, visible, assign, settle } from './dom.js';
const keys={male:'男',m:'男',female:'女',f:'女',yes:'是',true:'是',no:'否',false:'否',master:'硕士',mastersdegree:'硕士',硕士研究生:'硕士',bachelor:'本科',bachelorsdegree:'本科',fulltime:'全日制',全国普通高等院校全日制:'全日制'};
const key=s=>keys[norm(s)]||norm(s);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,operation){const end=Date.now()+1800;while(Date.now()<end){if(operation?.cancelled)throw new Error('已停止当前填写');const found=fn();if(found)return found;await delay(40);}throw new Error('关联菜单或选择结果未就绪，请手动检查');}
function options(el){
  const root=el.getRootNode(),ids=(el.getAttribute('aria-controls')||el.getAttribute('aria-owns')||'').split(/\s+/).filter(Boolean);
  const targets=ids.map(id=>root.getElementById?.(id)).filter(Boolean);
  return [...new Set(targets.flatMap(target=>{const lists=target.matches('[role=listbox]')?[target]:[...target.querySelectorAll('[role=listbox]')];return lists.length===1?[...lists[0].querySelectorAll('[role=option]')]:[];}))].filter(e=>visible(e)&&!e.closest('[aria-disabled=true],[disabled]'));
}
function exact(el,wanted){const matches=options(el).filter(o=>key(o.textContent)===key(wanted)||key(o.getAttribute('data-value'))===key(wanted));if(matches.length>1)throw new Error('关联菜单存在多个相同选项，请手动选择');return matches[0];}
function close(el){el.dispatchEvent(new el.ownerDocument.defaultView.KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));}
export async function chooseCombo(el,wanted,operation){
  if(el.getAttribute('aria-multiselectable')==='true')throw new Error('多选控件需手动确认');
  const before=el.tagName==='INPUT'?el.value:null;let clicked=false;
  try{
    el.focus({preventScroll:true});el.click();await settle();
    if(el.getAttribute('aria-expanded')!=='true'&&!options(el).length){el.dispatchEvent(new el.ownerDocument.defaultView.KeyboardEvent('keydown',{key:'ArrowDown',code:'ArrowDown',bubbles:true}));await settle();}
    if(!(el.getAttribute('aria-controls')||el.getAttribute('aria-owns')))throw new Error('控件没有明确关联菜单，请手动选择');
    if(!exact(el,wanted)&&el.tagName==='INPUT'&&!el.readOnly&&el.getAttribute('aria-readonly')!=='true')assign(el,wanted);
    const option=await until(()=>exact(el,wanted),operation);
    if(option.closest('[aria-multiselectable=true]'))throw new Error('多选控件需手动确认');
    option.click();clicked=true;
    await until(()=>key(readCombo(el))===key(wanted),operation);
    return readCombo(el);
  }finally{
    if(!clicked&&before!==null&&el.value!==before)assign(el,before);
    close(el);
  }
}
export async function restoreCombo(el,before){
  if(before)return chooseCombo(el,before);
  const scope=comboScope(el),owner=scope===el?el.parentElement:scope;
  const candidates=[...new Set([...el.querySelectorAll('button[aria-label]'),...(owner&&owner.querySelectorAll('[role=combobox]').length===1?[...owner.querySelectorAll(':scope > button[aria-label]')]:[])])].filter(e=>visible(e)&&!e.disabled&&/^(清空|清除|clear|clear selection)$/i.test(e.getAttribute('aria-label')));
  if(!candidates.length&&scope!==el&&el.tagName==='INPUT'&&!el.value&&scope.querySelector('[class*="__single-value"],[class$="-singleValue"]')){
    el.focus({preventScroll:true});el.dispatchEvent(new el.ownerDocument.defaultView.KeyboardEvent('keydown',{key:'Backspace',code:'Backspace',bubbles:true}));await until(()=>!readCombo(el));close(el);return '';
  }
  if(candidates.length!==1)throw new Error('控件无唯一清空按钮，请手动撤销');
  candidates[0].click();await until(()=>!readCombo(el));return '';
}
