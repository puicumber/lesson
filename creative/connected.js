const cfg=window.PORTAL_CONFIG;
let refreshing;
async function request(path,body,method=body?'POST':'GET',retry=true){
 const token=location.pathname.endsWith('/student.html')?null:sessionStorage.token;
 const r=await fetch(cfg.url+path,{method,headers:{apikey:cfg.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
 if(r.status===401&&retry&&token&&sessionStorage.refresh){
  if(token===sessionStorage.token){
   refreshing??=request('/auth/v1/token?grant_type=refresh_token',{refresh_token:sessionStorage.refresh},'POST',false).then(s=>{
    if(token===sessionStorage.token){sessionStorage.token=s.access_token;sessionStorage.refresh=s.refresh_token}
   }).finally(()=>refreshing=null);
   await refreshing;
  }
  if(!sessionStorage.token)throw Error();
  return request(path,body,method,false)
 }
 if(!r.ok)throw Error('Request failed '+r.status);
 const raw=await r.text();return raw?JSON.parse(raw):null
}
const rpc=(fn,d)=>request('/rest/v1/rpc/'+fn,d);
const teach=(op,d)=>rpc('creative_teacher',{op,d});
const learn=(op,d={})=>rpc('creative_student',{op,d,p_code:sessionStorage.pupil});
async function allRows(table,order='created_at.desc,id.desc'){
 let rows=[];
 for(;;){
 const page=await request('/rest/v1/'+table+'?select=*&order='+order+'&limit=500&offset='+rows.length);
 rows.push(...page);if(page.length<500)return rows;
 }
}
const decorate=l=>({...l,color:({sun:'#a9d8d1',record:'#f4b996'})[l.art]||'#dcd2ef'});
async function readTeacher(){
 const [people,old,results,tips,library]=await Promise.all([allRows('students','name,code'),allRows('materials'),allRows('results'),allRows('recommendations'),teach('library',{})]);
 const profiles=Object.fromEntries(people.map(s=>[s.code,s])),students=Object.keys(profiles);
 const tasks=(await Promise.all(students.map(student=>teach('progress',{student})))).flat().map(t=>{
 const events=kind=>t.history.filter(e=>e.kind===kind).map(e=>({...e.payload,time:Date.parse(e.created)}));
 return {...t,student:t.student_code,lesson:{id:t.lesson,title:t.title,questions:t.questions},changes:events('answer'),history:events('check')}
 });
 const states=Object.fromEntries(await Promise.all(students.map(async code=>[code,await rpc('desk_statuses',{p_code:code})])));
 return {states,profiles,students,old,results,tasks,tips:tips.map(x=>({...x,student:x.student_code,archived:x.archived_at})),library:library.reverse().map(decorate)}
}
async function api(action,d={}){
 if(action==='inspect')return inspectFile(d.file);
 if(location.pathname.endsWith('/student.html')){
 const result=await learn(action,d);
 if(action==='check')result.history=[result];
 return result
 }
 if(action==='read')return readTeacher();
 if(action==='student'){
 const code=crypto.randomUUID().replaceAll('-','');
 await request('/rest/v1/students',{code,name:d.name.trim(),level:d.level||null});return {id:code}
 }
 if(action==='recommend')return request('/rest/v1/recommendations',{student_code:d.student,title:d.title,note:d.note,url:d.url||null});
 if(['archive','tried'].includes(action))return request('/rest/v1/recommendations?id=eq.'+encodeURIComponent(d.id),{[action==='archive'?'archived_at':'tried_at']:new Date().toISOString()},'PATCH');
 if(action==='custom'||action==='material')return teach('save',d);
 return teach(action,d)
}
async function logout(){
 const staff=location.pathname.endsWith('/teacher.html');
 if(staff)await request('/auth/v1/logout?scope=local',{},'POST',false).catch(()=>{});
 clearDesk();location.replace(staff?'./?teacher':'./')
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function clearDesk(){for(const key of ['token','refresh','pupil'])sessionStorage.removeItem(key)}
