// Format only the precision requested by the control; never change the source profile.
export const DATE_FORMATS=['YYYY-MM-DD','YYYY/MM/DD','YYYY.MM.DD','YYYYMMDD','DD/MM/YYYY','MM/DD/YYYY','DD-MM-YYYY','MM-DD-YYYY','YYYY年MM月DD日','YYYY-MM','YYYY/MM','YYYY.MM','MM/YYYY','YYYYMM','YYYY年MM月','YYYY'];
export function dateParts(value){
  const m=String(value).match(/^(\d{4})(?:[-/.](\d{1,2})(?:[-/.](\d{1,2}))?)?$/);
  if(!m)throw new Error('日期资料需要明确的YYYY、YYYY-MM或YYYY-MM-DD');
  const y=+m[1],month=m[2]&&+m[2],day=m[3]&&+m[3],leap=y%4===0&&(y%100!==0||y%400===0);
  if(y<1||month!==undefined&&(month<1||month>12)||day!==undefined&&(day<1||day>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1]))throw new Error('日期不存在');
  return [m[1],month===undefined?'':String(month).padStart(2,'0'),day===undefined?'':String(day).padStart(2,'0')];
}
export function formatDate(value,format){
  const [y,m,d]=dateParts(value);
  if(format.includes('MM')&&!m||format.includes('DD')&&!d)throw new Error('日期资料精度不足，不补造月或日');
  return format.replace('YYYY',y).replace('MM',m).replace('DD',d);
}
function formatsIn(text){
  const hint=String(text||'').toUpperCase().replace(/Y{4}/g,'YYYY');
  const hits=DATE_FORMATS.filter(f=>hint.includes(f));
  return hits.filter(f=>!hits.some(g=>g!==f&&g.includes(f)));
}
export function controlDateFormat(el){
  if(el.type==='date')return 'YYYY-MM-DD';
  if(el.type==='month')return 'YYYY-MM';
  if(!['text','search','tel'].includes(el.type))return '';
  // Explicit format attributes outrank examples and descriptive labels.
  for(const sources of [
    ['data-date-format','data-format','format'].map(a=>el.getAttribute(a)),
    [el.placeholder,el.getAttribute('title')],
    [el.getAttribute('aria-label'),...(el.labels||[])].map(v=>typeof v==='string'?v:v?.textContent)
  ]){
    const formats=[...new Set(sources.flatMap(formatsIn))];
    if(formats.length>1)throw new Error('日期格式有歧义，请在网页中确认');
    if(formats.length)return formats[0];
  }
  const hints=[el.name,el.id,el.placeholder,el.getAttribute('aria-label'),...(el.labels||[])].map(v=>typeof v==='string'?v:v?.textContent).join(' ');
  if(!/日期|时间|年月|月份|date|month|awarded/i.test(hints))return '';
  // Browser validation resolves separator/order from patterns without executing page code.
  if(el.pattern){
    const probe=el.cloneNode(true),possible=DATE_FORMATS.filter(f=>{probe.value=formatDate('2032-11-23',f);return probe.checkValidity();});
    if(possible.length===1)return possible[0];
    if(possible.length) return ''; // Several valid formats: preserve the profile's unambiguous ISO value.
  }
  if(/仅.*年月|精确到月|年[\/\-年]?月|month\s*(?:only|and year)|year\s*and\s*month/i.test(hints)&&!/年月日|年.*月.*日/.test(hints))return 'YYYY-MM';
  if(el.maxLength===7)return 'YYYY-MM';
  if(el.maxLength===6)return 'YYYYMM';
  if(el.maxLength===4&&/年|year/i.test(hints))return 'YYYY';
  return '';
}
export function formattedDate(el,value){const format=controlDateFormat(el);return format?formatDate(value,format):value;}
