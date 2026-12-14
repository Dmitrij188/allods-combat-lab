/* Classic Web Worker: same engines and planner as the interactive page. */
self.window=self;
importScripts('combat-runes.js?v=0.55','combat-resources.js?v=0.55','combat-ai.js?v=0.55','pvp-lab.js?v=0.55','boss-lab.js?v=0.55','combat-batch.js?v=0.55');
let stopped=false,running=false;
self.onmessage=async e=>{
 const m=e.data;
 if(m.type==='stop'){stopped=true;return;}
 if(m.type!=='start'||running)return;
 stopped=false;running=true;
 try{
  const result=await CombatBatch.runSeries({engine:m.pvp?PvpLab:BossLab,base:m.base,slots:m.slots,pvp:m.pvp,n:m.n,cancelled:()=>stopped,report:result=>self.postMessage({type:'progress',result})});
  self.postMessage({type:'done',result});
 }catch(err){self.postMessage({type:'error',message:err.message});}
 finally{running=false;}
};
