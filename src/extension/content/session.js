import { VERSION } from '../shared/config.js';
export function withFillSession(engine){
  if(!engine||engine.sessionVersion===VERSION)return engine;
  let active=null;
  const idle=()=>{if(active)throw new Error('正在填写，请先停止或等待完成');};
  return {...engine,sessionVersion:VERSION,
    scan(){idle();return engine.scan();},
    async prepare(counts){
      idle();const operation={cancelled:false};active=operation;
      try{return {...await engine.prepare({...counts,operation}),cancelled:operation.cancelled};}
      catch(error){if(operation.cancelled)return {added:0,skipped:[error.message],cancelled:true};throw error;}
      finally{if(active===operation)active=null;}
    },
    async fill(request){
      idle();const operation={cancelled:false};active=operation;
      try{return {...await engine.fill({...request,operation}),cancelled:operation.cancelled};}
      finally{if(active===operation)active=null;}
    },
    async undo(){idle();return engine.undo();},
    cancel(){if(active)active.cancelled=true;return {requested:!!active};}
  };
}
