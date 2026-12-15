var escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function cover(l){
  const art=l.art==='record'?'<div class="disc"></div>':l.art==='sun'?'<div class="dawn"></div>':'Aa';
  return '<div class="cover" aria-hidden="true" style="background:'+l.color+'">'+art+'</div>';
}
function stamp(t){return new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function done(t){
  return t.override ?? t.history.some(a=>a.score/t.answers.length>=.8);
}

function customPage(container,lesson,task){
 const frame=document.createElement('iframe');
 frame.title=lesson.title;
 frame.setAttribute('sandbox','allow-scripts');
 frame.style.cssText='width:100%;height:78vh;border:0;border-radius:16px;background:white';
 const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src data:; base-uri 'none'; form-action 'none'";
 frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+lesson.html.replace(/<!doctype html>/i,'');
 container.append(frame);
 const status=document.createElement('p');
 status.setAttribute('role','status');
 container.append(status);
 if(!lesson.questions.length){
  status.textContent='Reference · No scored questions';
  return;
 }
 const form=document.createElement('form');
 form.className='panel';
 form.innerHTML='<h2>Check your understanding</h2>';
 const answers=task?task.answers.slice():lesson.questions.map(()=>null);
 const notes=[];
 let revision=task?.revision,queue=Promise.resolve(),failed=false;
 function feedback(result){
  let score=0;
  lesson.questions.forEach(([,options,right,why],i)=>{
   if(result?.feedback)[right,why]=result.feedback[i];const correct=answers[i]===options[right];
   if(correct)score++;
   notes[i].textContent=(correct?'Correct. ':'Answer: '+options[right]+'. ')+why;
  });
  status.textContent=score+' / '+answers.length+(task?' · Saved':' · Preview');
  status.scrollIntoView({block:'center'});
 }
 function update(action,body){
  if(!task){if(action==='check')feedback();return}
  status.textContent='Saving…';
  queue=queue.then(async()=>{
   if(failed)return;
   const result=await api(action,{...body,id:task.id,revision});
   revision=task.revision=result.revision;
   if(action==='check')feedback(result);
   else status.textContent='Saved';
  }).catch(()=>{failed=true;status.textContent='Save failed. Reload to review saved answers.'});
 }
 lesson.questions.forEach(([prompt,options],i)=>{
  const field=document.createElement('fieldset');
  const legend=document.createElement('legend');legend.textContent=prompt;field.append(legend);
  options.forEach(value=>{
   const label=document.createElement('label');label.className='choice';
   const radio=document.createElement('input');radio.type='radio';radio.name='q'+i;radio.required=true;radio.checked=answers[i]===value;
   radio.onchange=()=>{
    answers[i]=value;
    notes.forEach(n=>n.textContent='');
    update('answer',{index:i,value});
   };
   label.append(radio,value);field.append(label);
  });
  const note=document.createElement('p');notes.push(note);field.append(note);form.append(field);
 });
 const submit=document.createElement('button');submit.className='btn';submit.textContent='Check answers';form.append(submit);
 form.onsubmit=async e=>{
  e.preventDefault();
  form.querySelectorAll('input,button').forEach(el=>el.disabled=true);
  update('check',{answers:answers.slice()});
  await queue;
  if(!failed)form.querySelectorAll('input,button').forEach(el=>el.disabled=false);
 };
 container.append(form);
 const last=task?.history.at(-1);
 if(last&&answers.every((v,i)=>v===last.answers[i]))feedback(last);
}
