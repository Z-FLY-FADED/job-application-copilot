export const isPhone = el => el.type==='tel'||el.inputMode==='tel'||/(?:^|\s)tel(?:-national)?$/.test(el.autocomplete||'');
const phone=s=>{const value=String(s).normalize('NFKC').trim();return /^\+?[\d\s().-]+$/.test(value)&&/^\d{7,15}$/.test(value.replace(/\D/g,''))?{digits:value.replace(/\D/g,''),plus:value.startsWith('+')}:null;};
export const isPhoneValue=value=>!!phone(value);
export function sameWrittenValue(el,wanted,actual){
  if(actual===wanted)return !isPhone(el)||el.checkValidity();
  if(!isPhone(el))return false;
  const a=phone(wanted),b=phone(actual);
  return !!a&&!!b&&a.digits===b.digits&&a.plus===b.plus&&el.checkValidity();
}
export function occupied(el,value){return !!String(value||'').trim()&&!(isPhone(el)&&/^[\s()+_.-]*$/.test(value));}
