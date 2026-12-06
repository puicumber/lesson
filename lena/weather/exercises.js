const odd = [
  ['below zero · cold · cool · mild','mild','The other three describe low temperatures.'],
  ['damp · drizzling · drought · humid','drought','A drought means a prolonged lack of rain.'],
  ['boiling · freezing · hot · scorching','freezing','The other three describe heat.'],
  ['breeze · chilly · hurricane · windy','chilly','The other three refer to wind.'],
  ['changeable · fog · mist · smog','changeable','The other three can reduce visibility.'],
  ['pouring · showers · warm · wet','warm','The other three are associated with rain.']
].map(([prompt, answer, why]) => ({prompt, answer, why, choices: prompt.split(' · ')}));

const extreme = [
  ['The nights stayed unusually hot for over a week. The city recorded its longest h… this decade.','heatwave','An unusually hot spell.',['heat wave']],
  ['Snow and fierce winds trapped cars on the pass. It was the worst bl… of the winter.','blizzard','A severe snowstorm with strong winds.'],
  ['The river rose above the banks and covered the fields. The fl… reached the village that evening.','flood','Water covering normally dry ground.'],
  ['Hard pellets of ice bounced off the roof. The h… damaged several cars.','hail','Pieces of ice falling from clouds.'],
  ['We saw a flash, then the noise woke the baby. The th… was incredibly loud.','thunder','Thunder is what you hear.'],
  ['The reservoir was almost empty after months without rain. The dr… was affecting the whole region.','drought','A long period with too little rain.'],
  ['The summer m… brings months of seasonal rain to much of South Asia.','monsoon','The seasonal wind pattern that brings the rains.'],
  ['A flash of l… lit up the valley during the storm.','lightning','Lightning is what you see.'],
  ['A powerful tropical storm formed in the Atlantic. The h… reached the coast overnight.','hurricane','Hurricane is used for strong tropical cyclones in this region.']
];

const endings = [
  'roads, so leave more time for the journey.', 'from Monday onwards, with little day-to-day variation.',
  'skies for the eclipse.', 'sunshine after the morning cloud breaks.',
  'rain, so the outdoor concert is off.', 'winds that knocked down trees overnight.',
  'so bring both an umbrella and sunglasses.', 'fog, so visibility at the airport is poor.',
  'periods between the showers to dry the washing.'
];
const matchesWeather = [
  ['We’re hoping for clear …',2],['The weather will be changeable, …',6],['There were too few sunny …',8],
  ['The forecast is for heavy …',4],['Flights are delayed because of thick …',7],['Take care on the icy …',0],
  ['The east can expect bright …',3],['Several streets are blocked after strong …',5],['The weather should be more settled …',1]
].map(([prompt,index]) => ({prompt,answer:endings[index],choices:endings}));

const seasons = [
  ['January',[
    ['It’s ___ outside, and the temperature is close to 0°C.','freezing'],
    ['Ice has formed overnight, so the roads are ___.','icy'],
    ['There’ll be ___ winds along the coast.','strong'],
    ['We expect ___ rain across the west.','heavy'],
    ['During storms, ___ may bounce off the pavements.','hail']
  ]],
  ['April',[
    ['Some afternoons are quite ___ for early spring, reaching a comfortable 16°C.','mild'],
    ['Short rain ___ will move inland from the coast.','showers'],
    ['There will be ___ spells between the showers.','sunny'],
    ['The weather is ___: it can switch from rain to sunshine in minutes.','changeable'],
    ['There’ll be a light ___ near the harbour.','breeze']
  ]],
  ['July',[
    ['It still isn’t ___: conditions keep changing.','settled'],
    ['The coast will see ___ sunshine before lunch.','bright'],
    ['It’s only ___, so the rain is barely wetting the pavement.','drizzling'],
    ['At 22°C, it’s pleasantly ___ during the day.','warm'],
    ['Evenings feel ___ after the daytime warmth, and a light jacket helps.','cool']
  ]],
  ['October',[
    ['It feels rather ___ at 5°C when you go out early.','chilly'],
    ['There may be light ___ just above the water at dawn.','mist'],
    ['On other days the skies are ___, without a cloud in sight.','clear'],
    ['The weather is rather ___, and everything feels slightly wet.','damp'],
    ['It sometimes ___ with rain for hours.','pours']
  ]]
].map(([name, pairs]) => ({name,bank:pairs.map(([,answer])=>answer).sort().join(' · '),items:pairs.map(([prompt,answer])=>({prompt,answer}))}));

const sounds = [
  ['shower · drought','/aʊ/ as in owl'],['below · snow','/əʊ/ as in go'],
  ['cool · humid · monsoon · typhoon','/uː/ as in blue'],['flood · hurricane · thunder','/ʌ/ as in cup'],
  ['heavy · weather','/e/ as in bed'],['heatwave · breeze · freezing','/iː/ as in see'],
  ['pouring · storm · scorching · warm','/ɔː/ as in horse'],['drizzling · chilly','/ɪ/ as in sit'],
  ['bright · icy · lightning · mild','/aɪ/ as in my'],['clear · zero','/ɪə/ as in near']
];
const soundBank = sounds.map(([,answer])=>answer).sort();

const recallIds = ['weatherTemperature','weatherConditions','weatherEvents','weatherForecastWords'];
const recallHints = new Map([
  ['cold','The basic adjective for a low temperature.'],['hot','The basic adjective for a high temperature.'],
  ['boiling','Extremely hot (informal, related to heating water).'],['scorching','Extremely hot (suggests burning heat).'],
  ['cool','Slightly cold in a pleasant way.'],['mild','Use this for a winter that is warmer than expected.'],
  ['warm','A comfortably high temperature.'],['wet','Complete: We’ve had a ___ spring, with rain nearly every day.'],
  ['changeable','Complete: Take a jacket and sunglasses. The weather is very ___.'],
  ['clear','Complete: ___ skies will make it easy to see the stars.'],
  ['sunny','Complete: There’ll be ___ spells between the showers.'],
  ['bright','Complete: ___ sunshine is expected as the clouds break.'],
  ['strong','Complete: ___ winds brought down a tree.'],
  ['heavy','Complete: ___ rain flooded the underpass.'],
  ['thick','Complete: ___ fog reduced visibility to just a few metres.']
]);

const sections = [
  {tab:'Odd one out',id:'weatherOdd',title:'Find the odd one out',intro:'Which word belongs to a different group?',items:odd},
  {tab:'Extreme weather',id:'weatherExtreme',title:'Name the weather event',intro:'Type one word for each report. The opening letters are your clue.',items:extreme.map(([prompt,answer,why,alternate])=>({prompt,answer,why,alternate}))},
  {tab:'Match',id:'weatherMatch',title:'Match the forecast halves',intro:'Choose the ending that completes each sentence. Use each ending once.',items:matchesWeather},
  {tab:'Four seasons',id:'weatherSeasons',title:'Complete four seasonal forecasts',intro:'Type the missing word from the box for each season. Use each word once per season.',groups:seasons},
  {tab:'Sounds',id:'weatherSounds',title:'Find the shared vowel sound',intro:'Choose the example with the same vowel sound in the stressed part of each weather word. The symbols follow a standard British pronunciation model.',items:sounds.map(([prompt,answer])=>({prompt,answer,choices:soundBank}))},
  ...Object.entries(weatherWords).map(([name,words],index)=>({
    tab:['Recall · temperature','Recall · conditions','Recall · extremes','Recall · forecasts'][index],
    id:recallIds[index],title:name,intro:'Type the weather word from memory. Aim for 100% in each recall block.',
    items:words.map(([answer,ipa,definition,example])=>({prompt:recallHints.get(answer)||definition,answer,why:example,alternate:answer==='heatwave'?['heat wave']:[]}))
  }))
];
