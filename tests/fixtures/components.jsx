import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import Select from 'react-select';
import Inputmask from 'inputmask';
const schools=[{value:'demo-tech',label:'示例理工大学'},{value:'demo-college',label:'示例科技学院'}];
function App(){
  const [school,setSchool]=useState(null),[gender,setGender]=useState(null),[existing,setExisting]=useState(schools[1]);
  useEffect(()=>{
    Inputmask({mask:'(999) 999-9999',clearMaskOnLostFocus:false,showMaskOnHover:false}).mask(document.getElementById('phone-mask'));
    window.componentsReady=true;
  },[]);
  return <main>
    <h1>真实组件与流程补全验证（虚构资料）</h1>
    <section><h2>Education 1</h2><label htmlFor="react-school">School name</label>
      <Select inputId="react-school" instanceId="test-school" classNamePrefix="demo" options={schools} value={school} onChange={setSchool} isClearable required menuPortalTarget={document.body}/>
    </section>
    <section><label htmlFor="react-existing">学校名称</label><Select inputId="react-existing" instanceId="test-existing" options={schools} value={existing} onChange={setExisting} isClearable/></section>
    <section><label htmlFor="react-gender">Gender</label><Select inputId="react-gender" instanceId="test-gender" options={[{value:'male',label:'Male'},{value:'female',label:'Female'}]} value={gender} onChange={setGender} isSearchable={false} isClearable aria-required="true"/></section>
    <label>Mobile phone<input id="phone-mask" type="tel" pattern={'\\(\\d{3}\\) \\d{3}-\\d{4}'}/></label>
    <label>手机号<input id="bad-phone" type="tel" pattern="[0-9]{11}"/></label>
    <label>编号<input id="ordinary-number" onInput={event=>{event.target.value=event.target.value.replace(/(\d{3})(\d{3})(\d{4})/,'$1 $2 $3');}}/></label>
    <section id="stop-fields">{[0,1,2,3,4].map(i=><label key={i}>停止测试字段{i}<input id={'stop-'+i}/></label>)}</section>
    <label>必填邮箱<input id="required-empty" type="email" required/></label>
    <label>已填错误邮箱<input id="invalid-email" type="email" defaultValue="not-an-email"/></label>
    <label>语言<input id="aria-required" aria-required="true"/></label>
    <label>技能<textarea id="aria-invalid" aria-invalid="true" defaultValue="网页返回错误"/></label>
    <label><input id="terms" type="checkbox"/>我已阅读并同意条款</label>
    <button id="submit" type="button" onClick={()=>window.submits++}>提交申请</button>
  </main>;
}
window.submits=0;createRoot(document.getElementById('root')).render(<App/>);
