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
 const inline=lesson.questions.length&&/<div\s+data-desk-quiz\s*>\s*<\/div>/i.test(lesson.html);
 if(inline)inlinePractice(frame,lesson,task);
 container.append(frame);
 if(inline)return;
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

// Called inside the sandbox. The parent owns authentication and the save queue.
function practiceView(){
 const root=document.querySelector('[data-desk-quiz]');
 if(!root)return;
 window.addEventListener('message',function connect(event){
  if(event.source!==parent||event.data?.type!=='desk-connect'||!event.ports.length)return;
  window.removeEventListener('message',connect);
  const channel=event.ports[0];
  const {questions,answers}=event.data;
  function add(parent,tag,text){
   const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
  }
  const tabs=add(root,'div','');tabs.className='actions';
  const notice=add(root,'p','');notice.setAttribute('role','status');
  const pages=[],buttons=[],notes=[];
  function progress(){
   notice.textContent=answers.filter(v=>v!==null).length+' / '+answers.length+' answered';
  }
  function show(index){
   pages.forEach((page,i)=>{page.hidden=i!==index;buttons[i].setAttribute('aria-pressed',String(i===index))});
  }
  questions.forEach(([prompt,options],i)=>{
   const part=Math.floor(i/10);
   if(!pages[part]){
    pages.push(add(root,'div',''));
    const button=add(tabs,'button','Part '+(part+1));
    button.type='button';button.onclick=()=>show(part);buttons.push(button)
   }
   const field=add(pages[part],'fieldset','');
   add(field,'legend',(i+1)+'. '+prompt);
   options.forEach(value=>{
    const label=add(field,'label','');
    const radio=add(label,'input','');radio.type='radio';radio.name='desk-q-'+i;
    radio.checked=answers[i]===value;
    radio.onchange=()=>{
     answers[i]=value;notes[i].textContent='';progress();
     channel.postMessage({action:'answer',index:i,value})
    };
    label.append(document.createTextNode(value))
   });
   notes.push(add(field,'p',''))
  });
  pages.slice(0,-1).forEach((page,i)=>{
   const next=add(page,'button','Next');next.type='button';next.onclick=()=>{show(i+1);buttons[i+1].focus()}
  });
  const check=add(root,'button','Check answers');check.type='button';check.className='accent';
  const status=add(root,'p','');status.setAttribute('role','status');
  function lock(value){root.querySelectorAll('input').forEach(el=>el.disabled=value);check.disabled=value}
  check.onclick=()=>{
   const missing=answers.indexOf(null);
   if(missing>=0){
    show(Math.floor(missing/10));status.textContent='Complete question '+(missing+1)+' first.';
    root.querySelector('[name="desk-q-'+missing+'"]').focus();return
   }
   lock(true);channel.postMessage({action:'check'})
  };
  channel.onmessage=({data})=>{
   status.textContent=data.text;
   if(data.failed)lock(true);
   if(data.feedback){
    lock(false);
    data.feedback.forEach(([key,why],i)=>{
     const correct=questions[i][1][key];
     notes[i].textContent=(answers[i]===correct?'Correct. ':'Answer: '+correct+'. ')+(why||'')
    })
   }
  };
  progress();show(0);channel.postMessage({action:'ready'})
 });
}
function inlinePractice(frame,lesson,task){
 const questions=lesson.questions;
 const answers=task?task.answers.slice():questions.map(()=>null);
 const channel=new MessageChannel();
 const send=(text,extra={})=>channel.port1.postMessage({text,...extra});
 let queue=Promise.resolve(),failed=false,checking=false,pending=0;
 function result(attempt){
  send(attempt.score+' / '+answers.length+(task?' · Saved':' · Preview'),{feedback:attempt.feedback})
 }
 channel.port1.onmessage=({data})=>{
  if(failed||checking||!frame.isConnected||!data)return;
  const {action,index,value}=data;
  if(action==='ready'){
   const last=task?.history.at(-1);
   if(last&&answers.every((v,i)=>v===last.answers[i]))result(last);
   return
  }
  if(action==='answer'){
   if(!Number.isInteger(index)||!questions[index]?.[1].includes(value))return;
   answers[index]=value
  }else if(action==='check'&&!answers.includes(null))checking=true;
  else return;
  if(!task){
   if(checking){
    result({score:questions.filter((q,i)=>q[1][q[2]]===answers[i]).length,feedback:questions.map(q=>q.slice(2))});
    checking=false
   }
   return
  }
  const body=action==='check'?{answers:answers.slice()}:{index,value};
  pending++;send('Saving…');
  queue=queue.then(async()=>{
   if(failed)return;
   const response=await api(action,{...body,id:task.id,revision:task.revision});
   pending--;task.revision=response.revision;
   if(action==='check'){result(response);checking=false}
   else if(!pending)send('Saved')
  }).catch(()=>{failed=true;send('Save failed. Reload to review saved answers.',{failed:true})})
 };
 frame.addEventListener('load',()=>{
  frame.contentWindow.postMessage({type:'desk-connect',questions:questions.map(q=>q.slice(0,2)),answers},'*',[channel.port2])
 },{once:true});
 frame.srcdoc+='<script>('+practiceView.toString()+')()</script>'
}
