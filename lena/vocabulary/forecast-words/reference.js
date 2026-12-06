const search = document.getElementById('search');
const topics = document.getElementById('topics');
const entries = document.getElementById('entries');
const matches = document.getElementById('matches');
const groups = Object.entries(weatherWords).map(([name, words], index) => {
  const section = document.createElement('section');
  section.id = 'topic-' + index;
  const heading = document.createElement('h2');
  heading.textContent = name;
  const link = document.createElement('a');
  link.href = '#' + section.id;
  link.className = 'pill';
  link.textContent = name;
  topics.append(link);
  const grid = document.createElement('div');
  grid.className = 'word-grid';
  const cards = words.map(([word, ipa, definition, example]) => {
    const card = document.createElement('article');
    card.className = 'word';
    for (const [tag, cls, value] of [['h3','',word],['p','pronunciation',ipa],['p','',definition],['p','example',example]]) {
      const field = document.createElement(tag);
      field.className = cls;
      field.textContent = value;
      card.append(field);
    }
    grid.append(card);
    return card;
  });
  section.append(heading, grid);
  entries.append(section);
  return {section, link, cards};
});

function filter() {
  const query = search.value.toLowerCase().trim();
  let total = 0;
  groups.forEach(({section, link, cards}) => {
    let count = 0;
    cards.forEach(card => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
      if (!card.hidden) count++;
    });
    section.hidden = link.hidden = count === 0;
    total += count;
  });
  matches.textContent = total ? total + ' entries' : 'No entries match your search.';
}
search.addEventListener('input', filter);
filter();
