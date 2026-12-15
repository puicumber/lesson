const labels={done:'Done',todo:'To do',started:'In progress'};
function automatic(item,creative){
 if(creative)return item.override===false?'todo':done(item)?'done':item.changes.length?'started':'todo';
 const records=data.results.filter(r=>r.student_code===item.student_code);
 if(records.some(r=>r.activity==='done:'+item.id))return 'done';
 if(!item.activity)return 'todo';
 const keys=item.activity==='speak'?Portal.speakTask(item.url)?.keys||[]:Object.keys(PORTAL_ACTIVITIES[item.activity]||{});
 const mine=records.filter(r=>r.activity.startsWith(item.activity+'/'));
 if(keys.length&&keys.every(k=>mine.some(r=>r.activity===item.activity+'/'+k&&!r.details?.partial&&r.total>0&&r.score/r.total>=.8)))return 'done';
 return mine.length?'started':'todo'
}
function statusControl(item,creative=false){
 const owner=creative?item.student:item.student_code,key=(creative?'c:':'m:')+item.id;
 const title=creative?item.lesson.title:item.title;
 const wrap=document.createElement('div'),select=document.createElement('select'),note=document.createElement('small');
 wrap.className='status-picker';note.setAttribute('role','status');
 select.setAttribute('aria-label','Status · '+studentLabel(owner)+' · '+title);
 const auto=automatic(item,creative);
 for(const [value,name] of Object.entries({auto:'Auto · '+(auto==='todo'&&!creative&&!item.activity&&item.kind!=='homework'?'Assigned':labels[auto]),...labels}))select.add(new Option(name,value));
 const sync=()=>{select.value=data.states[owner]?.[key]||'auto';select.dataset.state=select.value==='auto'?auto:select.value};
 sync();
 select.onchange=async()=>{
  const state=select.value,view=data;
  select.disabled=true;note.textContent='Saving…';
  try{
   const saved=await rpc('desk_set_status',{p_code:owner,p_key:key,p_state:state});
   if(saved!==state)throw Error();
   view.states[owner][key]=state;
   note.textContent='Saved ✓';
  }catch{note.textContent='Save failed. Refresh to check.'}
  finally{if(view===data)sync();select.disabled=false}
 };
 wrap.append(select,note);return wrap
}
