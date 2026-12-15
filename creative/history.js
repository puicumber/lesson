function archive(parent,owner,progress=false){
 const list=data.old.filter(m=>!owner||owner===m.student_code);
 const records=data.results.filter(r=>(!owner||r.student_code===owner)&&!r.activity.startsWith('me:'));
 const grouped=new Map(),unmatched=new Map();
 for(const r of records){
  const found=list.filter(m=>m.student_code===r.student_code&&(r.activity==='done:'+m.id||(m.activity&&m.activity!=='speak'&&r.activity.startsWith(m.activity+'/'))||(m.activity==='speak'&&Portal.speakTask(m.url)?.keys.some(k=>r.activity==='speak/'+k))));
  const map=found.length===1?grouped:unmatched,key=found.length===1?found[0]:r.student_code;
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(r)
 }
 function add(el,tag,text,cls=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=text;el.append(n);return n
 }
 const h=add(parent,'h3','Original portal · '+list.length+' assignments');
 const search=add(parent,'input','');search.type='search';search.placeholder='Find an assignment or student';search.setAttribute('aria-label',search.placeholder);
 const area=add(parent,'section','','archive');
 search.oninput=()=>{for(const el of area.children)el.hidden=!el.firstChild.textContent.toLowerCase().includes(search.value.trim().toLowerCase())};
 function line(title,items,m){
  const el=add(area,'details','','item');
  const manual=m&&m.kind==='homework'&&!m.activity;
  const marked=items.some(r=>r.activity==='done:'+m?.id);
  const attempts=items.filter(r=>!r.activity.startsWith('done:'));
  const checks=attempts.filter(r=>!r.details?.partial);
  add(el,'summary',title+(manual?' · Manual review':'')+(marked?' · Done ✓':'')+(progress?' · '+checks.length+' checked · '+(attempts.length-checks.length)+' drafts':''));
  el.ontoggle=()=>{
   if(!el.open||el.children.length>1)return;
   if(m)add(el,'p',[stamp(m.created_at),m.note,m.due].filter(Boolean).join(' · '),'muted');
   if(manual){
    add(el,'p','This page does not send answers. Review it together and mark it done manually.');
    if(!marked&&progress)el.append(button('Mark done',async e=>{
     if(!confirm('Mark “'+m.title+'” done for '+studentLabel(m.student_code)+'?'))return;
     e.currentTarget.disabled=true;
     await request('/rest/v1/results',{student_code:m.student_code,activity:'done:'+m.id,score:1,total:1,details:{teacher:true}});
     await draw('Progress',owner)
    }))
   }
   const groups=new Map();
   for(const r of [...attempts].reverse()){
    if(!groups.has(r.activity))groups.set(r.activity,[]);
    groups.get(r.activity).push(r)
   }
   for(const [key,events] of groups){
    const [set,ex]=key.split('/');
    const block=add(el,'section','','exercise');
    add(block,'h4',window.PORTAL_ACTIVITIES?.[set]?.[ex]||key);
    const finals=events.filter(r=>!r.details?.partial);
    const score=r=>r.total!=null&&r.score!=null?r.score+' / '+r.total:'Unscored';
    if(finals.length)add(block,'p','First '+score(finals[0])+' · Latest '+score(finals.at(-1))+' · Checked '+finals.length);
    const changes=new Map();
    const text=v=>Array.isArray(v)?v.map(text).join(', '):v&&typeof v==='object'?Object.values(v).map(text).join(' · '):String(v??'—');
    for(const r of events)for(const [id,value] of Object.entries(r.details?.answers||{})){
     const a=value&&typeof value==='object'?value:{a:value};
     if(!changes.has(id))changes.set(id,{steps:[]});
     const row=changes.get(id);
     row.q=a.q||row.q||id;row.c=a.c??row.c;
     if(!row.steps.length&&a.f!==undefined)row.steps.push({v:text(a.f),ok:a.fok});
     const v=text(a.a??value);
     if(row.steps.at(-1)?.v!==v)row.steps.push({v,ok:a.ok,time:r.created_at});
    }
    for(const row of changes.values()){
     const q=add(block,'details','','answer');
     add(q,'summary',text(row.q));
     row.steps.forEach((s,i)=>add(q,'p',(i?'Revision '+i:'First answer')+' · '+s.v+(s.ok===true?' ✓':s.ok===false?' ✗':'')+(s.time?' · '+stamp(s.time):''),s.ok===true?'correct':s.ok===false?'incorrect':''));
     if(row.c!=null)add(q,'p','Answer key · '+text(row.c),'muted');
    }
    const log=add(block,'details','','answer');add(log,'summary','Timeline · '+events.length);
    for(const r of events){
     const entry=add(log,'details','','answer');add(entry,'summary',stamp(r.created_at)+' · '+(r.details?.partial?'Draft':score(r)));
     for(const [id,a] of Object.entries(r.details?.answers||{}))add(entry,'p',text(a?.q||id)+' → '+text(a?.a??a));
    }
   }
  }
 }
 for(const [id,items] of unmatched)if(progress)line(studentLabel(id)+' · Unlinked history · '+items.length,items);
 for(const m of list)line((owner?'':studentLabel(m.student_code)+' · ')+m.title+' · '+m.kind,grouped.get(m)||[],m)
}
