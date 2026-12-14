const codes = [
 ['PO','by mouth','Route'],['IV','into a vein','Route'],['IM','into a muscle','Route'],['SC','under the skin','Route'],['PR','by the rectal route','Route'],['INH','by inhalation','Route'],['NEB','by nebuliser','Route'],
 ['prn','as needed','Schedule'],['stat','immediately','Schedule'],['od','once a day','Schedule'],['om','in the morning','Schedule'],['on','at night','Schedule'],['bd','twice a day','Schedule'],['tds','three times a day','Schedule'],['qds','four times a day','Schedule'],['4–6h','every four to six hours','Schedule'],['8h','every eight hours','Schedule'],['1–4h','every one to four hours','Schedule'],
 ['g','gram','Unit'],['mg','milligram','Unit'],['µg','microgram','Unit'],['mL','millilitre','Unit'],['TT','two tablets','Quantity']
];
const prompts = [
 ['Extract A','“For the first record, the route reads by mouth. The schedule says twice a day.”', [['A · Route','PO'],['A · Schedule','bd']]],
 ['Extract B','“In the next record, the route is into a muscle. The timing field says immediately.”',[['B · Route','IM'],['B · Timing','stat']]],
 ['Extract C','“For the third record, the route is by inhalation, and the schedule reads as needed.”',[['C · Route','INH'],['C · Schedule','prn']]],
 ['Extract D','“The last record has two unit labels. The first is milligrams and the second is micrograms.”',[['D · First unit','mg'],['D · Second unit','µg']]]
];
const find = code=>codes.find(row=>row[0]===code)[1];
const byId=id=>document.getElementById(id);
function make(tag,text,cls){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
let card=0;
function showCard(reveal=false){
 const [code,meaning,type]=codes[card];
 byId('count').textContent=type+' · '+(card+1)+' / '+codes.length;
 byId('code').textContent=code;
 byId('meaning').textContent=meaning;
 byId('meaning').hidden=!reveal;
 byId('flip').textContent=reveal?'Hide meaning':'Show meaning';
 byId('flip').setAttribute('aria-expanded',String(reveal));
 byId('prev').disabled=card===0;
 byId('next').disabled=card===codes.length-1;
}
byId('prev').onclick=()=>{card--;showCard();};
byId('next').onclick=()=>{card++;showCard();};
byId('flip').onclick=()=>showCard(byId('meaning').hidden);
codes.forEach(([code,meaning])=>byId('key').append(make('dt',code),make('dd',meaning)));
showCard();

const main=document.querySelector('main');
const tabs=byId('tabs');
const panels=[['Vocabulary',byId('words')]];
const tracker=window.Track;
const saveStatus={saving:'Saved in this browser · sending to Teacher’s Desk…',pending:'Saved in this browser · waiting to send.',offline:'Saved in this browser · waiting to send.',saved:'Saved to Teacher’s Desk.'};
let saving;
tracker?.onStatus(status=>{if(saving&&saveStatus[status])saving.textContent=saveStatus[status];});
const portalId = new URLSearchParams(location.search).get('c')?.trim() || null;
const draftKey=id=>'draft:medication-chart:'+JSON.stringify([portalId,id]);
function restoreDraft(id){
 try{return JSON.parse(localStorage.getItem(draftKey(id))||'null');}catch{return null;}
}
function writeDraft(id,answers){
 try{localStorage.setItem(draftKey(id),JSON.stringify(answers));return true;}catch{return false;}
}
const normalize=value=>value.trim().toLowerCase().replace(/μ/g,'µ').replace(/[–—]/g,'-').replace(/\s/g,'').replace(/\./g,'').replace(/^mcg$/,'µg');
const restores=[];
function build(label,id,intro,groups,choice=false,dictation=false){
 const panel=make('section');
 panel.id=id;
 const header=make('div','','card');
 header.append(make('h2',label),make('p',intro));
 if(dictation){
  const audio=make('audio');
  audio.controls=true;
  audio.hidden=true;
  const file=make('input');
  file.type='file';file.accept='audio/*';
  const fileLabel=make('label','Open an audio recording from your teacher (optional)');
  fileLabel.htmlFor='recording';file.id='recording';
  let source;
  file.onchange=()=>{
   audio.pause();
   if(source)URL.revokeObjectURL(source);
   source=file.files[0]?URL.createObjectURL(file.files[0]):null;
   audio.hidden=!source;
   if(source)audio.src=source;
   else audio.removeAttribute('src');
  };
  header.append(fileLabel,file,audio);
 }
 panel.append(header);
 const items=[];
 const score=make('p');
 const status=make('p');
 score.setAttribute('role','status');status.setAttribute('role','status');
 const check=make('button','Check answers','check');check.disabled=true;
 for(const {title,script,rows} of groups){
  if(title)panel.append(make('h3',title));
  if(script){
   const details=make('details','','card');
   details.append(make('summary','Read instead of listening'),make('p',script,'record'));
   panel.append(details);
  }
  for(const [prompt,answer,options] of rows){
   const box=make('article','','question');
   const field=make(choice?'select':'input');
   field.id=id+'-'+items.length;
   if(choice){
    field.add(new Option('Choose a meaning',''));
    options.forEach(value=>field.add(new Option(value)));
   }else{field.autocomplete='off';field.spellcheck=false;}
   const name=make('label',prompt);name.htmlFor=field.id;
   const feedback=make('p','','feedback');feedback.id=field.id+'-feedback';feedback.hidden=true;
   field.setAttribute('aria-describedby',feedback.id);
   field.addEventListener(choice?'change':'input',()=>{
    feedback.hidden=true;score.textContent='';
    status.textContent=writeDraft(id,items.map(item=>item.field.value))?'Draft saved in this browser.':'Browser storage is unavailable.';
   });
   box.append(name,field,feedback);panel.append(box);
   items.push({prompt,answer,field,feedback});
  }
 }
 const correct=item=>Boolean(item.field.value.trim())&&normalize(item.field.value)===normalize(item.answer);
 function grade(){
  const filled=items.filter(item=>item.field.value.trim()).length;
  const total=items.length;
  const count=items.filter(correct).length;
  items.forEach(item=>{
   const answered=Boolean(item.field.value.trim());
   item.feedback.hidden=!answered;
   if(!answered)return;
   item.feedback.className='feedback '+(correct(item)?'good':'wrong');
   item.feedback.textContent=correct(item)?'Correct.':'Answer: '+item.answer+(choice?'.':' · '+find(item.answer)+'.');
  });
  score.textContent=count+' of '+total+' correct.'+(filled<total?' '+(total-filled)+' unanswered.':'');
  return {filled,total,count};
 }
 check.onclick=()=>{
  const {filled,total,count}=grade();
  if(!filled)return;
  status.textContent=writeDraft(id,items.map(item=>item.field.value))?'Saved in this browser.':'Browser storage is unavailable.';
  if(!tracker)return;
  saving=status;
  if(tracker.online)status.textContent=saveStatus.pending;
  items.forEach((item,index)=>{
   if(item.field.value.trim())tracker.answer(id,index,item.prompt,item.field.value.trim(),item.answer,correct(item),count,total);
  });
  if(filled===total)tracker.finish(id,count,total);
 };
 restores.push(state=>{
  const draft=restoreDraft(id);
  items.forEach((item,index)=>{item.field.value=draft?.[index]??state[id]?.answers?.[index]?.a??'';});
  const checked=state[id]?.answers;
  if(checked&&items.every((item,index)=>item.field.value.trim()===(checked[index]?.a??'')))grade();
  check.disabled=false;
 });
 panel.append(check,score,status);main.insertBefore(panel,byId('review'));panels.push([label,panel]);
}
const choiceRows=['PO','IM','SC','INH','NEB','prn','stat','om','on','od','tds','qds','mg','µg'].map((code,index)=>{
 const row=codes.find(x=>x[0]===code);
 const pool=row[2]==='Unit'?[['','gram'],['','milligram'],['','microgram'],['','millilitre']]:codes.filter(x=>x[2]===row[2]);
 const others=pool.filter(x=>x[1]!==row[1]).slice(-3).map(x=>x[1]);
 others.splice(index%4,0,row[1]);
 return [code,row[1],others];
});
build('Decode','medDecode','Choose the meaning of each entry.',[{rows:choiceRows}],true);
build('Recall','medRecall','Write the shorthand used in the textbook. Use a hyphen for a range.',[
 {title:'Routes',rows:codes.slice(0,7).map(([code,meaning])=>[meaning,code])},
 {title:'Schedules',rows:codes.slice(7,18).map(([code,meaning])=>[meaning,code])},
 {title:'Units and quantity',rows:codes.slice(18).map(([code,meaning])=>[meaning,code])}
]);
build('Dictation','medDictation','Listen to your teacher or open their recording. Write only the shorthand in the matching fields. You can also reveal each extract and transfer the key words from the text.',prompts.map(([title,script,rows])=>({title,script,rows})),false,true);
panels.push(['Read back',byId('review')]);

const buttons=panels.map(([label,panel],index)=>{
 const button=make('button',label);
 button.id=panel.id+'-tab';
 button.setAttribute('role','tab');
 button.setAttribute('aria-controls',panel.id);
 panel.setAttribute('aria-labelledby',button.id);
 panel.tabIndex=0;
 button.onclick=()=>open(index);
 button.onkeydown=event=>{
  const target={ArrowLeft:(index-1+panels.length)%panels.length,ArrowRight:(index+1)%panels.length,Home:0,End:panels.length-1}[event.key];
  if(target===undefined)return;
  event.preventDefault();open(target);buttons[target].focus();
 };
 tabs.append(button);return button;
});
function open(index){
 panels.forEach(([,panel],i)=>{panel.hidden=i!==index;buttons[i].tabIndex=i===index?0:-1;buttons[i].setAttribute('aria-selected',String(i===index));});
}
open(0);
(async()=>{
 let saved={};
 try{if(tracker)saved=(await tracker.init('medication-chart'))||{};}catch{/* The browser draft is still available. */}
 restores.forEach(restore=>restore(saved));
})();
