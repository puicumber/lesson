window.STUDENT_CODE=sessionStorage.pupil;
Portal.code=()=>sessionStorage.pupil;
const originalPortal=Portal.getPortal,originalLink=Portal.withCode;
Portal.withCode=url=>{
 if(String(url).startsWith('#task-'))return url;
 try{const u=new URL(url,'https://puicumber.github.io/lesson/');if(/^https?:$/.test(u.protocol))return originalLink(u.href)}catch{}
 return '#'
};
Portal.getPortal=async code=>{
 const d=await originalPortal(code);if(code!==sessionStorage.pupil)return d;if(!d?.student)return d;
 try{return await addCreative(d,code)}catch{const msg=document.getElementById('msg');msg.hidden=false;msg.textContent='Creative assignments could not load. Refresh to try again.';return d}
};
async function openTask(){
 try{await showTask()}catch{const warning=document.createElement('p');warning.className='panel';warning.textContent='Could not open the task. Please refresh and try again.';document.body.prepend(warning)}
}
async function showTask(){
 if(!location.hash.startsWith('#task-'))return;
 const t=await learn('get',{id:location.hash.slice(6)});
 t.history=t.last?[t.last]:[];
 const l=decorate(unpackLesson(t.lesson));
 const wrap=document.querySelector('.wrap');
 wrap.hidden=true;
 const main=document.createElement('main');main.className='wrap';document.body.append(main);
 main.innerHTML='<div class="row"><button class="btn ghost">My materials</button><span class="muted">'+'Creative'+'</span></div><header class="hero panel">'+cover(l)+'<h1>'+escapeText(l.title)+'</h1><p>'+escapeText(l.guide)+'</p><em>'+escapeText(l.example)+'</em></header>';
 main.querySelector('button').onclick=()=>{history.replaceState(null,'','student.html');location.reload()};
 if(l.pdf&&(l.html||l.questions.length)){
   main.querySelector('.row span').remove();
   attachDocument(main.querySelector('.row'),l.pdf);
 }else showPdf(main,l.pdf);
 window.scrollTo(0,0);
 if(l.questions.length){
 const reset=document.createElement('button');reset.className='btn ghost small';reset.textContent='Reset answers';
 reset.onclick=async()=>{
 if(!confirm('Clear current answers? Previous attempts will remain in Progress.'))return;
 reset.disabled=true;
 try{await learn('reset',{id:t.id,revision:t.revision});location.reload()}catch{reset.textContent='Refresh before resetting'}
 };main.append(reset)
 }
 if(l.html){
   main.querySelector("header").remove();
   const bar=main.querySelector('.row');
   bar.querySelector('span')?.remove();
   const reset=main.querySelector(':scope > button');
   if(reset)bar.append(reset);
   customPage(main,l,t);
   // Legacy quizzes still need scrolling below the embedded lesson.
   main.classList.add('lesson-view');
   if(main.lastElementChild.tagName==='IFRAME'){
     document.body.classList.add('reading');
     main.classList.add('full-lesson');
   }
   return;
 }
 if(!l.questions.length)return;
 const form=document.createElement('form');form.className='panel';
 form.innerHTML=l.questions.map(([q,options],i)=>'<fieldset><legend>'+escapeText(q)+'</legend>'+options.map(v=>'<label class="choice"><input required type="radio" name="q'+i+'" value="'+escapeText(v)+'" '+(v===t.answers[i]?'checked':'')+'>'+escapeText(v)+'</label>').join('')+'<p class="muted"></p></fieldset>').join('')+'<button class="btn">Check answers</button><p role="status"></p>';
 main.append(form);
 const statusBox=form.querySelector('[role=status]'),check=form.querySelector('button');
 let revision=t.revision,queue=Promise.resolve(),failed=false;
 function feedback(attempt){
  form.querySelectorAll('fieldset p').forEach((el,i)=>{
   const [,options]=l.questions[i];const [right,why]=attempt.feedback[i];
   el.textContent=(attempt.answers[i]===options[right]?'Correct. ':'Answer: '+options[right]+'. ')+why;
  });
  statusBox.textContent=attempt.score+' / '+t.answers.length+' · Saved';
 }
 const last=t.history.at(-1);
 if(last&&last.answers.every((v,i)=>v===t.answers[i]))feedback(last);
 function save(action,body){
  statusBox.textContent='Saving…';
  queue=queue.then(async()=>{
   if(failed)return;
   const result=await api(action,{...body,id:t.id,revision});
   revision=t.revision=result.revision;
   if(action==='check')feedback(result.history.at(-1));
   else statusBox.textContent='Saved';
  }).catch(()=>{failed=true;check.disabled=true;statusBox.textContent='Save failed. Reload to review saved answers.'});
 }
 form.onchange=e=>{
  const index=Number(e.target.name.slice(1));
  t.answers[index]=e.target.value;
  form.querySelectorAll('fieldset p').forEach(el=>el.textContent='');
  save('answer',{index,value:e.target.value});
 };
 form.onsubmit=e=>{
  e.preventDefault();
  form.querySelectorAll('input,button').forEach(el=>el.disabled=true);save('check',{answers:t.answers.slice()});queue.then(()=>{if(!failed)form.querySelectorAll('input,button').forEach(el=>el.disabled=false)});
 };
}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#task-'))openTask();else if(document.querySelector('main.wrap'))location.reload()});
window.addEventListener('load',openTask);

function attachDocument(bar,file){
 const open=document.createElement('button');
 open.className='btn ghost pdf-open';open.textContent='PDF';
 open.title=file.name;open.setAttribute('aria-haspopup','dialog');
 open.setAttribute('aria-label','View PDF · '+file.name);
 bar.append(open);
 open.onclick=()=>{
  const dialog=document.createElement('dialog');
  dialog.className='pdf-reader';dialog.setAttribute('aria-label',file.name);
  const close=document.createElement('button');
  close.className='btn ghost small';close.textContent='Close';close.autofocus=true;
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{dialog.remove();open.focus({preventScroll:true})};
  document.body.append(dialog);
  showPdf(dialog,file,true);
  dialog.querySelector('.row').append(close);
  dialog.showModal();
 };
}
