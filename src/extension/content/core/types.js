// Common editable surfaces. Nested editors/combobox inputs are filtered by eligible().
export const FIELD_SELECTOR = 'input,textarea,select,[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"],[role="combobox"]';
export const isCombo = el => el?.getAttribute('role') === 'combobox' && el.tagName !== 'SELECT';
export const isRichText = el => !['INPUT','TEXTAREA','SELECT'].includes(el.tagName) && el.isContentEditable && !isCombo(el);
const compact = s => String(s || '').replace(/\s+/g, ' ').trim();
export function readCombo(el) {
  if(el.tagName === 'INPUT') return el.value;
  const selected = el.querySelector('[data-selected-value],.ant-select-selection-item,.el-select__selected-item,.MuiSelect-select');
  let value = compact(selected?.textContent);
  if(!value) {
    const copy = el.cloneNode(true);
    copy.querySelectorAll('input,button,[role=listbox],[role=option],[aria-hidden=true]').forEach(e=>e.remove());
    value = compact(copy.textContent);
  }
  const placeholder = el.getAttribute('aria-placeholder') || el.getAttribute('data-placeholder');
  if(value === placeholder || /^(?:请选择(?:一项)?|请搜索|select(?: an? option)?|please select(?: an? option)?|choose(?: an? option)?)$/i.test(value)) return '';
  return value || el.getAttribute('data-value') || '';
}
