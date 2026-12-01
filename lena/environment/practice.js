const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
function openTab(selected) {
  tabs.forEach(tab => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', active);
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  });
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', event => {
    const next = {
      ArrowLeft: tabs[(index + tabs.length - 1) % tabs.length],
      ArrowRight: tabs[(index + 1) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1]
    }[event.key];
    if (!next) return;
    event.preventDefault();
    openTab(next);
    next.focus();
  });
});

const views = document.querySelectorAll('[data-view]');
views.forEach(button => button.addEventListener('click', () => {
  const ongoing = button.dataset.view === 'activity';
  views.forEach(view => view.setAttribute('aria-pressed', view === button));
  document.getElementById('timeline').classList.toggle('ongoing', ongoing);
  document.getElementById('view-example').innerHTML = ongoing
    ? 'In 2046, residents <strong>will be repairing</strong> their bikes at neighbourhood repair cafés. This is part of everyday life then.'
    : 'By 2046, the city <strong>will have opened</strong> three repair cafés. The openings are complete by then.';
}));

const forms = [
  ['Hopefully, the city ___ enough money for the solar panels by next summer.', ['will be saving', 'will have saved'], 1, 'By next summer is the deadline for reaching the savings target.'],
  ['The clean-up starts at nine and ends at noon. This time tomorrow, at ten, we ___ litter along the river.', ['will be collecting', 'will have collected'], 0, 'Ten o’clock falls inside the clean-up, so it will be in progress.'],
  ['The last stop opens on Saturday. By Sunday, the council ___ the whole cycle route.', ['will be completing', 'will have completed'], 1, 'The entire route will be ready by Sunday.'],
  ['Don’t call between two and three. We ___ how to cut single-use packaging with the shop owners.', ['will be discussing', 'will have discussed'], 0, 'The discussion will be under way during that time.'],
  ['The final diesel bus is staying until 2047, so the city ___ all of them by the end of 2046.', ['won’t be replacing', 'won’t have replaced'], 1, 'At the end of 2046, the replacement programme will still be incomplete.'],
  ['The air-quality team will be out from 8 to 11 tomorrow. ___ air samples when we arrive at 9?', ['Will they be taking', 'Will they have taken'], 0, 'The question asks whether sampling will be under way at the moment we arrive.'],
  ['Between 9 and 11 on Saturday, volunteers ___ trees in the park. Come and join them.', ['will have planted', 'will be planting'], 1, 'The invitation is to join the activity while it is under way.'],
  ['The old depot’s last day is Friday. By Monday, it ___ for good.', ['will have closed', 'will be closing'], 0, 'By Monday the closure will already be complete.']
];

const gaps = [
  ['The last solar panel goes up on Thursday. By Friday, the team ___ all 80 panels. (fit)', ['will have fitted', 'will have fit'], 'All 80 panels will be in place by Friday.'],
  ['Our field trip runs from 9 to 12. At 10 tomorrow, we ___ water samples. (take)', ['will be taking'], 'Ten o’clock falls during the field trip.'],
  ['We still have five streets to cover, and we can only do three today. We ___ the survey by tonight. (not finish)', ['will not have finished'], 'The survey will still be incomplete tonight.'],
  ['The river clean-up starts at noon and lasts three hours. Don’t call me at one. I ___ litter. (collect)', ['will be collecting'], 'One o’clock is in the middle of the activity.'],
  ['Look at the installation schedule. By the time the school reopens, the builders ___ the new bike shelter. (build)', ['will have built'], 'The shelter will be ready when school reopens.'],
  ['The bus operator has a rail replacement service from 8 to 11. At nine, the buses ___ their usual route. (not follow)', ['will not be following'], 'The replacement service is in progress at nine.'],
  ['We have received eight of the twelve recycling bins. The final four arrive tomorrow morning. By lunchtime, we ___ all twelve. (receive)', ['will have received'], 'By lunchtime, the full delivery will be complete.'],
  ['The project has funding for the whole year. This time next month, researchers ___ the city’s air quality. (monitor)', ['will be monitoring'], 'The researchers’ work will be ongoing next month.']
];

const questions = [
  ['How many trees / the council / plant / by the end of March?', ['How many trees will the council have planted by the end of March?'], 'Ask about the total already reached by the end of March.'],
  ['What / you / do / this time tomorrow / at the clean-up?', ['What will you be doing this time tomorrow at the clean-up?', 'What will you be doing at the clean-up this time tomorrow?'], 'Ask what activity will be in progress at that time.'],
  ['The city / replace / all the diesel buses / by 2046?', ['Will the city have replaced all the diesel buses by 2046?'], 'Ask whether the entire replacement will be complete by the deadline.'],
  ['Where / the engineers / test / the water / at ten tomorrow?', ['Where will the engineers be testing the water at ten tomorrow?'], 'Ask where the activity will be under way at ten.'],
  ['How much money / we / save / by the end of the year?', ['How much money will we have saved by the end of the year?'], 'Ask for the total accumulated by that future point.'],
  ['You / use / the community garden / tomorrow afternoon?', ['Will you be using the community garden tomorrow afternoon?'], 'The future continuous can ask about someone’s arrangements.']
];

const edits = [
  ['By the time the museum reopens, it will have went through its energy audit.', ['will have gone'], 'The past participle of go is gone.'],
  ['At this time tomorrow, we will testing the flood sensors.', ['will be testing'], 'Put be between will and the -ing form.'],
  ['By Monday, the cleaners won’t have took all the broken equipment away.', ['will not have taken'], 'After won’t have, use taken, the past participle of take.'],
  ['From nine to noon tomorrow, will the team be check the new cycle lanes?', ['will the team be checking'], 'After be, use the -ing form. In a question, put the subject after will.']
];

const exercises = [
  ['practice', 'environmentForms', forms.map(([prompt, choices, correct, reason]) => ({prompt, choices, answers: [choices[correct]], reason}))],
  ['gaps', 'environmentGaps', gaps.map(([prompt, answers, reason]) => ({prompt, answers, reason}))],
  ['questions', 'environmentQuestions', questions.map(([prompt, answers, reason]) => ({prompt, answers, reason}))],
  ['edit', 'environmentEdit', edits.map(([prompt, answers, reason]) => ({prompt, answers, reason}))]
];

const tracker = window.Track;
const make = (tag, text, cls) => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (cls) element.className = cls;
  return element;
};
const normalize = text => text.toLowerCase().replace(/’/g, "'")
  .replace(/\bwon't\b/g, 'will not').replace(/\b(i|you|he|she|it|we|they)'ll\b/g, '$1 will')
  .replace(/[‐‑–—]/g, '-').replace(/[?!.]+$/g, '').trim().replace(/\s+/g, ' ');
const correct = item => item.answers.some(answer => normalize(answer) === normalize(item.value()));
const saveMessages = {
  saving: 'Saving result…',
  saved: 'Result saved to Teacher’s Desk.',
  offline: 'Result saved in this browser. Reopen this page to retry syncing.',
  idle: ''
};
let activeSave;
tracker?.onStatus(status => {
  if (activeSave) activeSave.textContent = saveMessages[status] || '';
});

function buildExercise([panelId, id, data]) {
  const panel = document.getElementById(panelId);
  const score = make('p', '', 'status');
  const save = make('p', '', 'status');
  score.setAttribute('role', 'status');
  save.setAttribute('role', 'status');
  const items = data.map((item, index) => {
    const card = make('article', '', 'question');
    const heading = make('h3', (index + 1) + '. ' + item.prompt);
    heading.id = id + '-prompt-' + index;
    const field = make('div', '', 'choices');
    const feedback = make('p', '', 'feedback');
    feedback.id = id + '-feedback-' + index;
    feedback.hidden = true;
    const changed = () => {
      feedback.hidden = true;
      score.textContent = '';
      save.textContent = '';
    };
    let value, restore, focus;
    if (item.choices) {
      let selected = '';
      field.setAttribute('role', 'group');
      field.setAttribute('aria-labelledby', heading.id);
      const buttons = item.choices.map(choice => {
        const button = make('button', choice, 'choice');
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-describedby', feedback.id);
        button.onclick = () => { restore(choice); changed(); };
        field.append(button);
        return button;
      });
      restore = answer => {
        selected = item.choices.includes(answer) ? answer : '';
        buttons.forEach(button => button.setAttribute('aria-pressed', button.textContent === selected));
      };
      value = () => selected;
      focus = () => buttons[0].focus();
    } else {
      const input = make('input', '', 'answer-input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('aria-labelledby', heading.id);
      input.setAttribute('aria-describedby', feedback.id);
      input.addEventListener('input', changed);
      field.append(input);
      restore = answer => { input.value = answer || ''; };
      value = () => input.value.trim();
      focus = () => input.focus();
    }
    card.append(heading, field, feedback);
    panel.append(card);
    return {...item, value, restore, focus, feedback};
  });

  function grade() {
    const count = items.filter(correct).length;
    items.forEach(item => {
      const ok = correct(item);
      item.feedback.className = 'feedback ' + (ok ? 'good' : 'retry');
      item.feedback.textContent = (ok ? 'Correct. ' : 'Model answer: ' + item.answers[0].replace(/[?.]$/, '') + (item.answers[0].endsWith('?') ? '? ' : '. ')) + item.reason;
      item.feedback.hidden = false;
    });
    score.textContent = count + ' of ' + items.length + ' correct.';
    return count;
  }

  const check = make('button', 'Check answers', 'action');
  check.disabled = true;
  panel.append(check, score, save);
  const localKey = id === 'environmentForms' ? 'teacher-desk:environment:answers' : 'teacher-desk:environment:' + id;
  check.onclick = () => {
    const missing = items.find(item => !item.value());
    if (missing) {
      score.textContent = 'Complete every item in this tab before checking.';
      missing.focus();
      return;
    }
    const count = grade();
    if (tracker) {
      activeSave = save;
      items.forEach((item, index) => tracker.answer(id, index, item.prompt, item.value(), item.answers[0], correct(item), count, items.length));
      tracker.finish(id, count, items.length);
      if (!tracker.online) save.textContent = 'Result saved in this browser.';
      return;
    }
    try {
      localStorage.setItem(localKey, JSON.stringify(items.map(item => item.value())));
      save.textContent = 'Result saved in this browser.';
    } catch {
      save.textContent = 'Browser storage is unavailable.';
    }
  };

  return saved => {
    try {
      const answers = tracker ? items.map((item, index) => saved[id]?.answers?.[index]?.a) : JSON.parse(localStorage.getItem(localKey) || '[]');
      items.forEach((item, index) => item.restore(answers[index]));
      if (items.every(item => item.value())) grade();
    } finally {
      check.disabled = false;
    }
  };
}

const restoreExercises = exercises.map(buildExercise);
async function restore() {
  let saved = {};
  try {
    if (tracker) saved = await tracker.init('environment');
  } catch {
    // Checking remains available when fetching past progress fails.
  }
  restoreExercises.forEach(restoreExercise => {
    try { restoreExercise(saved); } catch { /* One inaccessible result does not block the rest. */ }
  });
}
restore();
