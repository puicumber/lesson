function recentChecks(){
 const checks=[];
 for(const task of data.tasks){
  for(const entry of task.history)checks.push({owner:task.student,title:task.lesson.title,target:'c'+task.id,time:entry.time,score:entry.score,total:task.answers.length});
 }
 for(const record of data.results){
  if(record.details?.partial||!record.activity.includes('/')||record.activity.startsWith('me:'))continue;
  const owner=record.student_code;
  const matches=data.old.filter(m=>m.student_code===owner&&m.activity===record.activity.split('/')[0]&&m.activity!=='speak');
  const material=matches.length===1?matches[0]:null;
  checks.push({owner,title:material?.title||record.activity,target:material?'m'+material.id:'unlinked',time:Date.parse(record.created_at),score:record.score,total:record.total})
 }
 return checks.sort((a,b)=>b.time-a.time)
}
function dashboard(){
 const checks=recentChecks();
 box.innerHTML='<section class="overview"><div><h2>Lesson overview</h2><div class="row"></div></div><div class="metrics"></div></section><div class="row"><h2>Recent checks</h2></div><div class="reviews"></div>';
 box.querySelector('.overview .row').append(button('Create material',()=>edit(),true),button('Import HTML / ZIP',()=>authorEditor()));
 for(const [name,count,label] of [['Students',data.students.length,data.students.length===1?'Student':'Students'],['Library',data.library.length,'In library'],['Progress',data.old.length+data.tasks.length,'Assignments']]){
  const metric=button('',()=>draw(name));
  metric.className='';
  metric.innerHTML='<strong>'+count+'</strong>'+label;
  box.querySelector('.metrics').append(metric)
 }
 const summary=document.createElement('details');
 const heading=document.createElement('summary');
 heading.textContent='Portal records';
 const totals=document.createElement('p');
 totals.textContent=[
  data.old.length+' original assignments',
  data.results.length+' original progress records',
  data.tasks.length+' Creative assignments',
  data.tasks.reduce((count,task)=>count+task.history.length,0)+' Creative checks',
  data.tips.length+' recommendations including archived'
 ].join(' · ');
 summary.append(heading,totals);
 box.append(summary);
 const reviews=box.querySelector('.reviews');
 const toggle=button('Below 80%',()=>{toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true'));render()});
 toggle.setAttribute('aria-pressed','false');
 box.querySelector('.overview + .row').append(toggle);
 function render(){
  const low=toggle.getAttribute('aria-pressed')==='true';
  toggle.textContent=low?'Show all checks':'Below 80%';
  reviews.replaceChildren();
  const recent=checks.filter(c=>!low||c.total>0&&c.score/c.total<.8).slice(0,12);
  if(!recent.length)reviews.textContent=low?'No checks below 80%.':'No checks yet.';
  for(const c of recent){
   const row=button('',async()=>{
    await draw('Progress',c.owner);
    const target=[...box.querySelectorAll('[data-target]')].find(el=>el.dataset.target===c.target);
    if(!target)return;
    const details=target.matches('details')?target:target.querySelector('details');
    if(details)details.open=true;
    target.tabIndex=-1;target.focus();target.scrollIntoView({block:'start'})
   });
   row.className='review';
   const name=studentLabel(c.owner);
   row.innerHTML='<i aria-hidden="true">'+esc(name[0])+'</i><span><strong>'+esc(c.title)+'</strong><small>'+esc(name)+' · '+stamp(c.time)+'</small></span><b>'+ (c.total?Number(c.score)+' / '+Number(c.total):'Review')+'</b>';
   if(c.total&&c.score/c.total<.8)row.lastChild.className='low';
   reviews.append(row)
  }
 }
 render()
}
function answerFilter(container){
 const cards=[...container.querySelectorAll('.answer-comparison')];
 const incorrect=cards.filter(card=>card.dataset.result==='incorrect').length;
 if(!cards.length)return;
 const bar=document.createElement('div');bar.className='filters';
 const label=document.createElement('small');label.textContent=incorrect+' incorrect · '+cards.length+' answered';
 bar.append(label);
 if(incorrect&&incorrect<cards.length){
  const toggle=button('Only incorrect',()=>{
   const active=container.classList.toggle('only-errors');
   toggle.textContent=active?'Show all answers':'Only incorrect';
   toggle.setAttribute('aria-pressed',String(active))
  });
  bar.append(toggle)
 }
 cards[0].before(bar)
}
