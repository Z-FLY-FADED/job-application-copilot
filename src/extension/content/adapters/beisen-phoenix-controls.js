import { assign, norm, settle, text, visible } from '../core/dom.js';
import { adapted } from '../core/controls.js';
import { formatDate } from '../core/dates.js';

const layerSelector='.common-unmodeled-layer__layerContent';
const optionSelector='.phoenix-selectList__listItem';
const disabledSelector='[inert],[aria-disabled=true],[aria-hidden=true],[disabled],.disabled,[class*="-disabled"],[class*="statusDisable"]';
const radioSelector='.phoenix-radio-group__radio';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const activeLayer=el=>visible(el)&&!el.closest('[class*="-leave"],[aria-hidden=true]');
export const phoenixUsable=el=>visible(el)&&!el.matches(':disabled')&&!el.closest(disabledSelector);

function click(el){
  const win=el.ownerDocument.defaultView;
  el.dispatchEvent(new win.MouseEvent('mousedown',{bubbles:true,cancelable:true}));
  el.dispatchEvent(new win.MouseEvent('mouseup',{bubbles:true,cancelable:true}));
  el.click();
}

async function waitFor(check,operation,message='网页未确认控件结果，请手动检查',timeout=2200){
  const deadline=Date.now()+timeout;
  do {
    if(operation?.cancelled)throw new Error('已停止当前填写');
    const result=check();
    if(result)return result;
    await delay(40);
  }while(Date.now()<deadline);
  throw new Error(message);
}

function one(elements,predicate){
  const hits=[...elements].filter(el=>phoenixUsable(el)&&predicate(el));
  if(hits.length>1)throw new Error('存在多个匹配选项，请在网页选择');
  return hits[0];
}

function existingLayers(el){
  return [...el.ownerDocument.querySelectorAll(layerSelector)].filter(activeLayer);
}

function close(field){
  const title=field.row.querySelector('.form-item__title');
  if(title?.isConnected)click(title);
}

async function open(field,selector,operation){
  close(field);
  const before=new Set(existingLayers(field.el));
  const trigger=field.el.querySelector('.phoenix-select__switchArrow');
  click(phoenixUsable(trigger)?trigger:field.el);
  return waitFor(()=>{
    const fresh=existingLayers(field.el).filter(layer=>!before.has(layer)&&layer.querySelector(selector));
    if(fresh.length>1)throw new Error('存在多个弹层，无法确定控件归属');
    return fresh[0];
  },operation,'未打开与字段对应的选择面板');
}

function selectValue(el){
  const values=[...el.querySelectorAll('.phoenix-select__content > :not(.phoenix-select__inputWrapper)')].map(text).filter(Boolean);
  return values.join(' / ')||el.querySelector('.phoenix-select__input')?.value.trim()||'';
}

function checkedRadio(el){
  const checked=[...el.querySelectorAll(radioSelector)].filter(radio=>{
    if(radio.matches('[aria-checked=true],.phoenix-radio--checked,.phoenix-radio--selected')||radio.querySelector('input[type=radio]:checked'))return true;
    const dot=radio.querySelector('.phoenix-radio__dot');
    return dot&&visible(dot)&&Number(dot.ownerDocument.defaultView.getComputedStyle(dot).opacity)>0.5;
  });
  return checked.length===1?text(checked[0]):'';
}

export function readPhoenix(field){
  const {el,kind}=field;
  if(kind==='ongoing')return String(el.checked);
  if(kind==='phoenix-radio')return checkedRadio(el);
  if(kind==='custom-select'||kind==='phoenix-date'||kind==='phoenix-area')return selectValue(el);
  return el.value;
}

const equivalences={
  性别:{男:['male','m'],女:['female','f']},
  学历:{大专:['专科','associate'],本科:['学士','bachelor','bachelor degree'],硕士研究生:['硕士','研究生','master','master degree'],博士研究生:['博士','phd','doctorate']},
  最高学位:{学士:['bachelor','bachelor degree'],硕士:['master','master degree'],博士:['phd','doctorate']},
  英语等级:{四级:['英语四级','大学英语四级','CET4','CET-4'],六级:['英语六级','大学英语六级','CET6','CET-6'],专业四级:['TEM4','专四'],专业八级:['TEM8','专八'],雅思:['IELTS'],托福:['TOEFL'],托业:['TOEIC']},
  获奖级别:{院校级:['校级','院级'],县市级:['市级','县级'],省区级:['省级'],国家级:['国级']},
  语言类型:{中文:['汉语','Chinese','Mandarin'],英语:['英文','English'],日语:['日文','Japanese'],韩语:['韩文','Korean'],法语:['法文','French'],德语:['德文','German']},
  掌握程度:{入门:['basic','beginner'],熟练:['proficient'],精通:['fluent'],母语:['native']}
};

function equivalent(label,value){
  if(label==='最高学历')label='学历';
  if(label==='听说'||label==='读写')label='掌握程度';
  const key=norm(value);
  for(const [canonical,aliases] of Object.entries(equivalences[label]||{})){
    if([canonical,...aliases].some(alias=>norm(alias)===key))return canonical;
  }
  return value;
}

function locationParts(value){
  const separate=value.normalize('NFKC').trim().split(/\s*[/>·,、，]\s*|\s+/).filter(Boolean);
  if(separate.length!==1)return separate;
  const joined=separate[0];
  const divisions=joined.match(/.{2,}?(?:特别行政区|自治区|自治州|地区|新区|省|市|县|区|盟|旗)/g);
  return divisions?.length>1&&divisions.join('')===joined?divisions:separate;
}

const areaName=value=>norm(value).replace(/(?:特别行政区|自治区|自治州|地区|新区|省|市|县|区|盟|旗)$/,'');
function locationMatches(path,wanted,leafOnly=false){
  const actual=locationParts(path).map(areaName),target=locationParts(wanted).map(areaName);
  if(!target.length||target.some(v=>!v))return false;
  return actual.some((_,idx)=>(!leafOnly||idx+target.length===actual.length)&&target.every((v,offset)=>actual[idx+offset]===v));
}

async function chooseList(field,wanted,operation){
  const layer=await open(field,'.phoenix-selectList',operation);
  const find=()=>{
    const items=layer.querySelectorAll(optionSelector);
    return one(items,e=>norm(text(e))===norm(wanted))||
      one(items,e=>field.label==='意向工作地点'?locationMatches(text(e),wanted):norm(text(e))===norm(equivalent(field.label,wanted)));
  };
  if(!find()){
    const search=layer.querySelector('.phoenix-selectList__searchWrapper input');
    if(phoenixUsable(search)){
      assign(search,field.label==='意向工作地点'?locationParts(wanted).at(-1):equivalent(field.label,wanted));
    }
  }
  const option=await waitFor(find,operation,'没有唯一匹配的下拉选项，请在网页选择');
  const chosen=text(option);
  click(option);
  await waitFor(()=>norm(readPhoenix(field))===norm(chosen),null);
}

async function chooseArea(field,wanted,operation){
  const layer=await open(field,'.area-selector-container',operation);
  const area=layer.querySelector('.area-selector-container');
  const footer=label=>one(area.querySelectorAll('.area-footer-button .phoenix-button'),e=>text(e)===label);
  try {
    const search=area.querySelector('.area-search-input input');
    if(!phoenixUsable(search))throw new Error('地区选择器没有可用搜索框');
    const place=locationParts(wanted).at(-1);
    assign(search,place);
    const row=await waitFor(()=>area.querySelector('.search-result')&&one(area.querySelectorAll('.area-item-container'),e=>{
      const path=text(e.querySelector('.area-item-path')),label=text(e.querySelector('.area-text-label'));
      return locationMatches([path,label].filter(Boolean).join('/'),wanted,true);
    }),operation,'未找到唯一的地区，请补充省市路径');
    const icon=row.querySelector('.area-item-name .icon-container');
    const chosen=text(row.querySelector('.area-text-label'));
    if(!phoenixUsable(icon))throw new Error('地区选项不可选择');
    if(!row.querySelector('.area-icon-RadioChecked'))click(icon);
    await waitFor(()=>text(area.querySelector('.select-area-text-label'))===chosen,operation,'地区选择未被确认');
    const confirm=footer('确定');
    if(!confirm)throw new Error('地区选择器未提供确认入口');
    click(confirm);
    await waitFor(()=>locationMatches(readPhoenix(field),chosen,true),null);
  }finally{
    if(activeLayer(layer)){const cancel=footer('取消');if(cancel)click(cancel);}
  }
}

const numeric=element=>Number(text(element).match(/\d+/)?.[0]);
const calendarTarget=(root,selector)=>one(root.querySelectorAll(selector),()=>true);
const normalizeDate=value=>value.replace(/[年月日]/g,'-').replace(/-$/,'').trim();
async function pickYear(calendar,year,monthOnly,operation){
  const trigger=calendarTarget(calendar,monthOnly?'.phoenix-calendar-month-panel-year-select':'.phoenix-calendar-year-select');
  if(numeric(trigger)===year)return;
  if(!trigger)throw new Error('未找到日历年份入口');
  click(trigger);
  const yearMenu=()=>calendarTarget(calendar,'.phoenix-calendar-year-panel');
  for(let step=0;step<15;step++){
    const panel=await waitFor(yearMenu,operation,'未打开年份面板');
    const years=[...panel.querySelectorAll('.phoenix-calendar-year-panel-year')];
    const match=one(years,e=>numeric(e)===year);
    if(match){click(match);return;}
    const min=Math.min(...years.map(numeric)),max=Math.max(...years.map(numeric));
    if(!years.length||year>=min&&year<=max)throw new Error('目标年份不可选');
    const nav=calendarTarget(panel,year<min?'.phoenix-calendar-year-panel-prev-decade-btn':'.phoenix-calendar-year-panel-next-decade-btn');
    if(!nav)throw new Error('日历年份无法切换');
    click(nav);
    await waitFor(()=>{
      const first=yearMenu()?.querySelector('.phoenix-calendar-year-panel-year');
      return first&&numeric(first)!==min;
    },operation,'日历年份没有切换');
  }
  throw new Error('目标年份超出控件切换范围');
}

async function chooseDate(field,wanted,operation){
  const layer=await open(field,'.phoenix-calendar',operation);
  const calendar=layer.querySelector('.phoenix-calendar');
  const monthOnly=calendar.classList.contains('phoenix-calendar-month-calendar');
  const format=monthOnly?'YYYY-MM':'YYYY-MM-DD';
  const target=formatDate(normalizeDate(wanted),format),[year,month,day]=target.split('-').map(Number);
  await pickYear(calendar,year,monthOnly,operation);
  if(!monthOnly){
    const monthTrigger=calendarTarget(calendar,'.phoenix-calendar-month-select');
    if(!monthTrigger)throw new Error('未找到日历月份入口');
    click(monthTrigger);
  }
  const monthChoice=await waitFor(()=>one(calendar.querySelectorAll('.phoenix-calendar-month-panel-month'),e=>numeric(e)===month),operation,'目标月份不可选');
  click(monthChoice);
  if(!monthOnly){
    const currentMonth='.phoenix-calendar-cell:not(.phoenix-calendar-last-month-cell):not(.phoenix-calendar-next-month-cell):not(.phoenix-calendar-next-month-btn-day)';
    const dayChoice=await waitFor(()=>{
      if(numeric(calendarTarget(calendar,'.phoenix-calendar-year-select'))!==year||numeric(calendarTarget(calendar,'.phoenix-calendar-month-select'))!==month)return null;
      return one(calendar.querySelectorAll(currentMonth+' .phoenix-calendar-date'),e=>numeric(e)===day);
    },operation,'目标日期不可选');
    click(dayChoice);
  }
  await waitFor(()=>{
    try {
      return formatDate(normalizeDate(readPhoenix(field)),format)===target;
    }catch{return false;}
  },null);
}

async function writeSchool(field,wanted,operation){
  const {el}=field,before=el.value,old=new Set(existingLayers(el));
  let selected=false;
  try {
    el.focus({preventScroll:true});
    assign(el,adapted(el,wanted));
    await settle();
    const options=()=>existingLayers(el).filter(layer=>!old.has(layer)).flatMap(layer=>
      [...layer.querySelectorAll(optionSelector+', [role=option], .phoenix-auto-complete__item')]);
    // A school can be free text. If the site offers candidates, its selected option is authoritative.
    const deadline=Date.now()+650;
    while(!options().length&&Date.now()<deadline&&!operation?.cancelled)await delay(40);
    if(operation?.cancelled)throw new Error('已停止当前填写');
    if(options().length){
      const option=one(options(),e=>norm(text(e))===norm(wanted));
      if(!option)throw new Error('学校候选项没有唯一匹配，请在网页选择');
      click(option);
      selected=true;
    }
    el.blur();
    await waitFor(()=>el.value===wanted||selected&&norm(el.value)===norm(wanted),null);
  }catch(error){
    if(!selected&&el.isConnected&&el.value!==before)assign(el,before);
    throw error;
  }finally{el.blur();}
}

function phoneValue(el,wanted){
  const phone=el.closest('.phoenix-phone-input');
  if(!phone)return wanted;
  const value=wanted.normalize('NFKC').trim();
  const digits=value.replace(/[\s().-]/g,'');
  if(!/^\+\d{7,15}$|^00\d{7,15}$/.test(digits))return digits;
  const prefix=text(phone).match(/^\+\d{1,4}/)?.[0];
  const international=digits.replace(/^00/,'+');
  if(!prefix||!international.startsWith(prefix)||international.length-prefix.length<6)throw new Error('资料的国际区号与网页所选区号不一致');
  return international.slice(prefix.length);
}

export async function writePhoenix(field,wanted,operation,{restore=false}={}){
  const {el,kind}=field;
  if(kind==='ongoing'){
    if(!['true','false'].includes(wanted))throw new Error('至今状态不明确');
    if(readPhoenix(field)!==wanted){
      const toggle=field.row.querySelector('.phoenix-checkbox__text')||el;
      if(!phoenixUsable(toggle))throw new Error('至今控件已禁用');
      click(toggle);
    }
    await waitFor(()=>readPhoenix(field)===wanted,null);
    return;
  }
  if(kind==='phoenix-radio'){
    const choice=one(el.querySelectorAll(radioSelector),e=>norm(text(e))===norm(equivalent(field.label,wanted)));
    if(!choice)throw new Error('单选项无法匹配或清空，请在网页核对');
    if(readPhoenix(field)!==text(choice))click(choice);
    await waitFor(()=>readPhoenix(field)===text(choice),null);
    return;
  }
  if(kind==='phoenix-school'&&!restore)return writeSchool(field,wanted,operation);
  if(kind==='text'||kind==='phoenix-school'){
    const value=restore?wanted:adapted(el,phoneValue(el,wanted));
    assign(el,value);
    await settle();
    if(el.value!==value)throw new Error('网页未保留输入值，请手动检查');
    return;
  }
  try{
    if(!wanted){
      const clear=el.querySelector('.phoenix-select__clearIcon');
      if(!clear||clear.closest(disabledSelector))throw new Error('该控件没有可用清空入口');
      click(clear);
      await waitFor(()=>!readPhoenix(field),null);
    }else if(kind==='phoenix-date')await chooseDate(field,wanted,operation);
    else if(kind==='phoenix-area')await chooseArea(field,wanted,operation);
    else await chooseList(field,wanted,operation);
  }finally{close(field);}
}
