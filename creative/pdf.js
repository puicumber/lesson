// The library list omits html. Keep the binary with the full lesson snapshot.
function unpackLesson(body){
 if(body.html?.format!=='desk-pdf-1')return body;
 return {...body,html:body.html.page,pdf:body.html.file}
}
function packLesson(body){
 if(!body.pdf)return body;
 const {pdf, ...lesson}=body;
 lesson.pdfName=pdf.name;
 lesson.html={format:'desk-pdf-1',page:body.html||'',file:pdf};
 if(new Blob([JSON.stringify(lesson)]).size>17800000)throw Error('size');
 return lesson
}
function showPdf(parent,file,expanded=false){
 if(!file)return;
 const section=document.createElement('section');
 section.className='panel';
 const title=document.createElement('strong');
 title.style.overflowWrap='anywhere';
 title.textContent=file.name;
 const row=document.createElement('div');
 row.className='row';
 const view=document.createElement('button');
 view.type='button';view.className='btn';view.textContent='View PDF';
 const frame=document.createElement('iframe');
 frame.title=file.name;frame.hidden=true;
 frame.style.cssText='width:100%;height:68vh;border:0';
 const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 view.onclick=()=>{
  if(!frame.src)frame.src=url;frame.hidden=!frame.hidden;
  view.textContent=frame.hidden?'View PDF':'Hide PDF'
 };
 if(expanded){frame.hidden=false;frame.src=url}
 else row.append(view);
 for(const label of ['Open in new tab','Download']){
  const link=document.createElement('a');
  link.href=url;link.textContent=label;link.className='btn ghost small';
  if(label==='Download')link.download=file.name;
  else{link.target='_blank';link.rel='noopener'}
  row.append(link)
 }
 section.append(title,row,frame);parent.append(section);
 const observer=new MutationObserver(()=>{
  if(!section.isConnected){URL.revokeObjectURL(url);observer.disconnect()}
 });
 observer.observe(document.body,{childList:true,subtree:true})
}
function pdfField(form,initial,required=false){
 const panel=document.createElement('div');
 const label=document.createElement('label');
 label.textContent=required?'PDF · up to 12 MB':'Attach PDF (optional) · up to 12 MB';
 const input=document.createElement('input');
 input.type='file';input.accept='.pdf,application/pdf';input.required=required;
 const preview=document.createElement('div');
 const remove=button('Remove attachment',()=>{input.value='';apply(null)});
 let current=initial,loading=false;
 function apply(file){
  current=file;preview.replaceChildren();remove.hidden=!file;
  showPdf(preview,file)
 }
 input.onchange=async()=>{
  const selected=input.files[0];if(!selected)return;
  loading=true;input.disabled=true;remove.disabled=true;
  const actions=[...form.querySelectorAll('button:enabled')];
  actions.forEach(action=>action.disabled=true);
  try{
   if(selected.size>12000000)throw Error();
   const bytes=new Uint8Array(await selected.arrayBuffer());
   if(!new TextDecoder().decode(bytes.slice(0,8)).startsWith('%PDF-')||!new TextDecoder().decode(bytes.slice(-2048)).includes('%%EOF'))throw Error();
   const chunks=[];
   for(let i=0;i<bytes.length;i+=24576)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
   apply({name:selected.name,data:chunks.join('')});
   if(required&&!form.elements.title.value)form.elements.title.value=selected.name.replace(/\.pdf$/i,'');
  }catch{input.value='';apply(null);preview.textContent='Choose a valid PDF up to 12 MB.'}
  finally{loading=false;input.disabled=false;remove.disabled=false;actions.forEach(action=>action.disabled=false)}
 };
 label.append(input);panel.append(label,preview,remove);
 form.querySelector('[role=status]').before(panel);
 apply(initial);
 return ()=>{if(loading)throw Error('loading');return current}
}
