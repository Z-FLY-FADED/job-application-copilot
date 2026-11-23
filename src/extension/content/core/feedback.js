import { isCombo, comboScope } from './types.js';
const marker='data-jobfill-written';
const watchers=new WeakSet();
const box=el=>isCombo(el)?comboScope(el):el;
export function clearWritten(el){el?.removeAttribute(marker);box(el)?.removeAttribute(marker);}
export function markWritten(el){
  if(!el?.isConnected)return;
  const target=box(el),root=target.getRootNode();
  if(!root.querySelector('style[data-jobfill-feedback]')){
    const style=el.ownerDocument.createElement('style');style.setAttribute('data-jobfill-feedback','');
    style.textContent=`[${marker}]{outline:2px solid #347b56!important;outline-offset:2px!important}`;
    (root.head||root).append(style);
  }
  target.setAttribute(marker,'true');
  if(!watchers.has(el)){const remove=()=>clearWritten(el);el.addEventListener('input',remove);el.addEventListener('change',remove);watchers.add(el);}
}
