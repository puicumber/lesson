const main = document.querySelector('main');
const tabs = document.getElementById('tabs');
const study = document.getElementById('study');
const tracker = window.Track;
const make = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};

const conditions = document.getElementById('conditions');
const reading = document.getElementById('reading');
const forecasts = [
  ['Clear skies','Clear skies and bright sunshine, with a light breeze on the coast.'],
  ['Showers','Changeable conditions, with sunny spells between the showers.'],
  ['Storm','Heavy rain and strong winds, with thunder and lightning after dark.']
];
forecasts.forEach(([label, text],index) => {
  const button = make('button',label,'pill');
  button.setAttribute('aria-pressed',String(index === 0));
  button.onclick = () => {
    Array.from(conditions.children).forEach(choice=>choice.setAttribute('aria-pressed',String(choice===button)));
    reading.textContent = text;
  };
  conditions.append(button);
});
reading.textContent = forecasts[0][1];

const normalize = text => String(text ?? '').toLowerCase().trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'');
const isCorrect = item => [item.answer,...(item.alternate||[])].some(value=>normalize(value)===normalize(item.read()));
const panels = [{label:'Study',node:study}];
const ready = [];
let lastSave;
tracker?.onStatus(status => {
  if (lastSave) lastSave.textContent = ({saving:'Saving result…',saved:'Result saved to Teacher’s Desk.',offline:'Result saved in this browser. Reopen to retry syncing.'})[status] || '';
});

function buildItem(item,id,index) {
  const card = make('article','','question');
  const prompt = make('h3',(index+1)+'. '+item.prompt);
  prompt.id = id+'-prompt-'+index;
  const feedback = make('p','','feedback');
  feedback.id = id+'-feedback-'+index;
  feedback.hidden = true;
  let input;
  if (item.choices && item.choices.length<=4) {
    input = make('div','','options');
    input.setAttribute('role','group');
    input.setAttribute('aria-labelledby',prompt.id);
    let value = '';
    const buttons = item.choices.map(choice => {
      const button = make('button', choice, 'choice');
      button.setAttribute('aria-pressed','false');
      button.onclick = () => { write(choice); input.dispatchEvent(new Event('input')); };
      input.append(button);
      return button;
    });
    function write(choice) {
      value = item.choices.includes(choice) ? choice : '';
      buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.textContent===value)));
    }
    Object.assign(item,{read:()=>value,write,focus:()=>buttons[0].focus()});
  } else {
    input = make(item.choices?'select':'input');
    if (item.choices) {
      input.add(new Option('Choose an answer',''));
      item.choices.forEach(choice=>input.add(new Option(choice)));
    } else {
      input.type='text';
      input.autocomplete='off';
      input.spellcheck=false;
    }
    input.setAttribute('aria-labelledby',prompt.id);
    input.setAttribute('aria-describedby',feedback.id);
    Object.assign(item,{read:()=>input.value.trim(),write:value=>{input.value=value||'';},focus:()=>input.focus()});
  }
  card.append(prompt,input,feedback);
  return {...item,card,input,feedback};
}

function buildSection(section) {
  const {id,tab,title,intro}=section;
  const node = make('section');
  node.id=id;
  node.setAttribute('role','tabpanel');
  const header=make('div','','card');
  header.append(make('h2',title),make('p',intro));
  node.append(header);
  const items=[];
  for(const group of section.groups||[{items:section.items}]) {
    const block=group.name?make('section','','season'):node;
    if(group.name){block.append(make('h3',group.name),make('p',group.bank,'note'));node.append(block);}
    group.items.forEach(item=>{
      const entry=buildItem(item,id,items.length);
      items.push(entry);
      block.append(entry.card);
    });
  }

  const check=make('button','Check answers','action');
  const score=make('p','','meta');
  const saved=make('p','','meta');
  score.setAttribute('role','status');
  saved.setAttribute('role','status');
  check.disabled=true;
  const localKey='lena:weather:'+id;
  items.forEach(item=>item.input.addEventListener('input',()=>{
    item.feedback.hidden=true;
    score.textContent='';
    saved.textContent='';
  }));
  function renderGrade() {
    const correct=items.filter(isCorrect).length;
    items.forEach(item=>{
      const ok=isCorrect(item);
      item.feedback.className='feedback '+(ok?'good':'retry');
      item.feedback.textContent=(ok?'Correct.':'Answer: '+item.answer.replace(/[.!?]$/,'')+'.')+(item.why?' '+item.why:'');
      item.feedback.hidden=false;
    });
    score.textContent=correct+' of '+items.length+' correct.';
    return correct;
  }
  check.onclick=()=>{
    const missing=items.find(item=>!item.read());
    if(missing){score.textContent='Complete every item in this tab before checking.';missing.focus();return;}
    const correct=renderGrade();
    try {
      localStorage.setItem(localKey,JSON.stringify(items.map(item=>item.read())));
      saved.textContent='Result saved in this browser.';
    } catch { saved.textContent='Browser storage is unavailable.'; }
    if(!tracker)return;
    lastSave=saved;
    items.forEach((item,index)=>tracker.answer(id,index,item.prompt,item.read(),item.answer,isCorrect(item),correct,items.length));
    tracker.finish(id,correct,items.length);
  };
  ready.push(previous=>{
    try {
      const local=JSON.parse(localStorage.getItem(localKey)||'[]');
      items.forEach((item,index)=>item.write(previous[id]?.answers?.[index]?.a??local[index]));
      if(items.every(item=>item.read()))renderGrade();
    } finally {check.disabled=false;}
  });
  node.append(check,score,saved);
  main.append(node);
  panels.push({label:tab,node});
}
sections.forEach(buildSection);
function activate(index) {
  panels.forEach(({button,node},position)=>{
    const active=index===position;
    button.setAttribute('aria-selected',String(active));
    button.tabIndex=active?0:-1;
    node.hidden=!active;
  });
}
panels.forEach((panel,index)=>{
  const button=make('button',panel.label,'pill');
  button.id=panel.node.id+'-tab';
  button.setAttribute('role','tab');
  button.setAttribute('aria-controls',panel.node.id);
  panel.node.setAttribute('aria-labelledby',button.id);
  panel.node.tabIndex=0;
  panel.button=button;
  tabs.append(button);
  button.onclick=()=>activate(index);
  button.onkeydown=event=>{
    const next={ArrowLeft:(index-1+panels.length)%panels.length,ArrowRight:(index+1)%panels.length,Home:0,End:panels.length-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    activate(next);
    panels[next].button.focus();
  };
});
activate(0);
(async()=>{
  let previous={};
  try {if(tracker)previous=(await tracker.init('weather'))||{};} catch {/* Local results remain available. */}
  ready.forEach(restore=>{try {restore(previous);} catch {/* A bad attempt does not block the other tabs. */}});
})();
