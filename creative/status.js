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
 const more=button('⋯',()=>manageAssignment(item,creative,owner,key,title,select));
 more.setAttribute('aria-label','Manage · '+studentLabel(owner)+' · '+title);
 more.style.cssText='padding:4px 10px;min-height:44px;font-size:20px';
 const line=document.createElement('div');
 line.style.cssText='display:flex;align-items:center;gap:4px';
 select.style.minWidth='0';line.append(select,more);
 wrap.append(line,note);return wrap
}

function manageAssignment(item,creative,owner,key,title,select){
 const modal=document.createElement('dialog');
 modal.style.cssText='width:min(420px,94vw);max-height:88dvh;overflow:auto;box-sizing:border-box;padding:20px';
 modal.setAttribute('aria-label','Manage assignment');
 document.body.append(modal);
 modal.onclose=()=>modal.remove();
 const context=studentLabel(owner)+' · '+title;
 const prefix=item.activity==='speak'?'speak/'+Portal.speakTask(item.url)?.id+'-':item.activity+'/';
 const revision=creative?item.revision:data.results.filter(r=>r.student_code===owner&&(r.activity==='done:'+item.id||(item.activity&&r.activity.startsWith(prefix)))).length;
 const call=action=>rpc('desk_manage',{p_code:owner,p_key:key,p_action:action,p_revision:revision});
 const actions={
  answers:['Reset answers','Clear current answers and return to automatic status. Previous attempts stay available to you.'],
  progress:['Reset progress','Permanently erase answers, scores and attempt history for this assignment. This cannot be undone.'],
  remove:['Remove from portal','Remove this assignment from this student’s portal. The library and other students stay unchanged.']
 };
 function text(tag,value){
  const node=document.createElement(tag);node.textContent=value;modal.append(node);return node
 }
 function action(label,fn){
  const b=button(label,fn);b.style.cssText='width:100%;margin:4px 0;min-height:44px';modal.append(b);return b
 }
 function menu(){
  modal.replaceChildren();text('h3',context);
  action('Change status',()=>{
   modal.replaceChildren();text('h3',context);
   const picker=select.cloneNode(true);picker.value=select.value;
   picker.style.cssText='width:100%;min-height:44px';
   modal.append(picker);picker.focus();
   action('Cancel',menu);
   action('Save status',()=>{modal.close();select.value=picker.value;select.dispatchEvent(new Event('change'));select.focus()});
  });
  for(const [id,[label]] of Object.entries(actions))action(label,()=>confirmAction(id));
  if(!creative)action('Previous answers',async()=>{
   modal.replaceChildren();text('h3',context);action('Back',menu).focus();
   try{
    const rows=await call('history');
    if(!rows.length)text('p','No previous answers saved by a reset.');
    for(const r of rows){
     text('h4',stamp(r.created_at)+' · '+r.activity+' · '+r.score+'/'+r.total);
     for(const a of Object.values(r.details?.answers||{}))text('p',[a.q,a.a,a.c].filter(Boolean).join(' → '));
    }
   }catch{text('p','Could not load previous answers.')}
  });
  action('Close',()=>modal.close());
 }
 function confirmAction(id){
  const [label,description]=actions[id];
  modal.replaceChildren();text('h3',label+'?');text('strong',context);text('p',description);
  if(!creative&&id!=='remove')text('p','Ask the student to close open exercise tabs before resetting.');
  const cancel=action('Cancel',menu);cancel.focus();
  const ok=action(label,async()=>{
   ok.disabled=cancel.disabled=true;modal.oncancel=e=>e.preventDefault();
   const note=text('p','Saving…');note.setAttribute('role','status');
   let result;
   try{result=await call(id)}catch{}
   modal.oncancel=null;
   if(result!=='ok'){
    note.textContent=result==='shared'?'Shared exercise set. Reset blocked to protect other assignments.':result==='stale'?'New answers or changes detected. Refresh before continuing.':'Could not confirm the change. Refresh to check.';
    action('Close',()=>modal.close()).focus();return
   }
   const reopen=dlg.open;modal.close();if(reopen)dlg.close();
   try{await draw(tab,student);if(reopen)studentView(owner);msg.textContent=label+' · Saved'}
   catch{msg.textContent='Saved. Refresh to see the changes.'}
  });
  ok.style.background='var(--green)';ok.style.color='var(--card)';
 }
 menu();modal.showModal();
}
