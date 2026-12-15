async function addCreative(d,code,classic=false){
 if(!d?.student)return d;
 const response=await fetch(PORTAL_CONFIG.url+'/rest/v1/rpc/creative_student',{method:'POST',headers:{apikey:PORTAL_CONFIG.key,'Content-Type':'application/json'},body:JSON.stringify({p_code:code,op:'list',d:{}})});
 if(!response.ok)throw Error('Creative unavailable');
 const tasks=await response.json();
 d.results??=[];d.materials??=[];
 for(const a of tasks.reverse()){
  const activity=a.total?a.id:null;
  if(activity)PORTAL_ACTIVITIES[a.id]={quiz:'Check answers'};
  d.materials.unshift({...a,activity,creative:true,url:(classic?'../creative/student.html':'')+'#task-'+a.id});
  if(a.best!=null)d.results.push({activity:a.id+'/quiz',total:a.total,best:a.best,attempts:1,last:a.created});
 }
 const statusResponse=await fetch(PORTAL_CONFIG.url+'/rest/v1/rpc/desk_statuses',{method:'POST',headers:{apikey:PORTAL_CONFIG.key,'Content-Type':'application/json'},body:JSON.stringify({p_code:code})});
 if(!statusResponse.ok)throw Error('Status unavailable');
 const states=await statusResponse.json();
 for(const m of d.materials){
  const state=states[(m.creative?'c:':'m:')+m.id];
  if(state){m.manualState=state;m.override=state==='done'}
 }
 return d
}
