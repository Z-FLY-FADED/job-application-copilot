// Common editable surfaces. Nested editors/combobox inputs are filtered by eligible().
export const FIELD_SELECTOR = 'input,textarea,select,[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"],[role="combobox"]';
export const isCombo = el => el?.getAttribute('role') === 'combobox' && el.tagName !== 'SELECT';
export const isRichText = el => !['INPUT','TEXTAREA','SELECT'].includes(el.tagName) && el.isContentEditable && !isCombo(el);
const compact = s => String(s || '').replace(/\s+/g, ' ').trim();
export function comboScope(el) {
  const host=el.closest('.ant-select,.el-select,[class*="__control"],[class$="-control"]');
  return host&&host.querySelectorAll('[role=combobox]').length===1?host:el;
}
export function readCombo(el) {
  const owner=comboScope(el);
  const selected = owner.querySelector('[data-selected-value],.ant-select-selection-item,.el-select__selected-item,.MuiSelect-select,[class*="__single-value"],[class$="-singleValue"]');
  let value = compact(selected?.textContent);
  if(el.tagName==='INPUT')return value||el.value;
  if(!value) {
    const copy = el.cloneNode(true);
    copy.querySelectorAll('input,button,[role=listbox],[role=option],[aria-hidden=true]').forEach(e=>e.remove());
    value = compact(copy.textContent);
  }
  const placeholder = el.getAttribute('aria-placeholder') || el.getAttribute('data-placeholder');
  if(value === placeholder || /^(?:请选择(?:一项)?|请搜索|select(?: an? option)?|please select(?: an? option)?|choose(?: an? option)?)$/i.test(value)) return '';
  return value || el.getAttribute('data-value') || '';
}
export function controlState(el,value){return isCombo(el)?JSON.stringify([value,el.tagName==='INPUT'?el.value:el.querySelector('input')?.value||'']):value;}
