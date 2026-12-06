// =====================================================================
//  ALL EDITABLE CONTENT LIVES HERE
//  Every text has an English (en) and Tamil (ta) version.
// =====================================================================

export const CONFIG = {
  name: 'Sudhan',
  // Gift box stays locked with a countdown until this moment (India time).
  // Add ?preview=1 to the URL to skip the lock while testing.
  unlockAt: '2026-12-09T00:00:00+05:30',
  age: '29',
  secretCode: '0924',
};

const P = (n, ext = 'webp') => `assets/photos/${n}.${ext}`;

// Photo gallery at the very end. Add more photos into assets/gallery/ and list them here.
export const GALLERY = [
  P(8), P(15), P(12), P(10), P(11), P(14), P(2), P(18), P(20), P(5),
  P(16), P(17), P(19), P(7), P(6), P(4), P(1), P(3, 'png'), P(13),
];

export const PHOTOS = {
  hi: P(8), // turns into particles in the "Hi" scene
  friends: [P(18), P(20), P(5), P(16), P(17), P(2)], // floating polaroids
  tunnel: [P(8), P(15), P(12), P(10), P(11), P(14), P(2), P(18), P(20), P(5), P(16), P(17), P(13), P(19), P(7), P(6), P(4), P(1), P(3, 'png')],
};

// Short screen texts
export const TEXT = {
  giftEye: { en: 'For Sudhan', ta: 'சுதனுக்காக' },
  giftTitle: { en: 'A little surprise<br/>for you', ta: 'உனக்காக ஒரு<br/>சின்ன சர்ப்ரைஸ்' },
  giftTap: { en: 'Tap the gift to open', ta: 'கிஃப்ட்டை தொட்டு திற' },
  giftLocked: { en: 'Opens on 9 December', ta: 'டிசம்பர் 9 அன்று திறக்கும்' },
  giftNotYet: { en: 'Not yet! Wait a little more', ta: 'இன்னும் இல்ல! கொஞ்சம் வெயிட் பண்ணு' },
  days: { en: 'Days', ta: 'நாள்' },
  hours: { en: 'Hours', ta: 'மணி' },
  mins: { en: 'Mins', ta: 'நிமிடம்' },
  secs: { en: 'Secs', ta: 'நொடி' },
  scroll: { en: 'Scroll down', ta: 'கீழே ஸ்க்ரோல் பண்ணு' },

  hiEye: { en: 'Where it began', ta: 'எங்க ஆரம்பிச்சது' },
  hiTitle: { en: 'It all started with<br/>a simple “Hi”', ta: 'ஒரு சின்ன “Hi”-ல தான்<br/>எல்லாம் ஆரம்பிச்சது' },

  friendsEye: { en: 'Before everything', ta: 'எல்லாத்துக்கும் முன்னாடி' },
  friendsTitle: { en: 'Friends first.<br/>Best friends forever.', ta: 'முதல்ல ஃப்ரெண்ட்ஸ்.<br/>எப்பவுமே பெஸ்ட் ஃப்ரெண்ட்ஸ்.' },

  tunnelEye: { en: 'Our moments', ta: 'நம்ம நிமிஷங்கள்' },
  tunnelTitle: { en: 'A few of my<br/>favourite moments', ta: 'எனக்கு பிடிச்ச<br/>சில நிமிஷங்கள்' },

  cakeEye: { en: '9 · 12 · 2026', ta: '9 · 12 · 2026' },
  cakeTitle: { en: 'Happy 29th Birthday', ta: 'இனிய 29வது பிறந்தநாள்' },
  cakeName: { en: 'Sudhan', ta: 'சுதன்' },
  cakeWish: { en: 'Close your eyes and make a wish', ta: 'கண்ணை மூடி ஒரு விஷ் பண்ணிக்கோ' },

  playEye: { en: 'Game time', ta: 'கேம் டைம்' },
  playTitle: { en: 'Let’s play', ta: 'விளையாடலாமா?' },
  quizTab: { en: 'Quiz', ta: 'குவிஸ்' },
  clawTab: { en: 'Love Claw', ta: 'லவ் க்ளா' },
  quizTitle: { en: 'How well do you know us?', ta: 'நம்மள பத்தி உனக்கு எவ்ளோ தெரியும்?' },
  question: { en: 'Question', ta: 'கேள்வி' },
  score: { en: 'Score', ta: 'ஸ்கோர்' },
  playAgain: { en: 'Play again', ta: 'மறுபடியும் விளையாடு' },
  quizPerfect: { en: 'Perfect score! You know us by heart.', ta: 'ஃபுல் மார்க்! நம்மள பத்தி எல்லாமே தெரியும்.' },
  quizGood: { en: 'So close! Not bad at all.', ta: 'கிட்ட வந்துட்ட! சூப்பர்.' },
  quizLow: { en: 'Hmm… you need to spend more time with me!', ta: 'ம்ம்… என் கூட இன்னும் நிறைய டைம் ஸ்பெண்ட் பண்ணணும்!' },
  clawTitle: { en: 'Catch a capsule, get a surprise', ta: 'ஒரு கேப்சூலை பிடி, ஒரு சர்ப்ரைஸ் கிடைக்கும்' },
  clawSign: { en: 'Love prizes', ta: 'லவ் பரிசுகள்' },
  clawHint: { en: 'Move ◀ ▶ then press Grab', ta: '◀ ▶ நகர்த்தி Grab அழுத்து' },
  clawReady: { en: 'Ready!', ta: 'ரெடி!' },
  clawMiss: { en: 'Missed! Try again', ta: 'மிஸ் ஆயிடுச்சு! மறுபடியும்' },
  clawSlip: { en: 'So close! It slipped', ta: 'அச்சோ! நழுவிடுச்சு' },
  clawWin: { en: 'You got one!', ta: 'கிடைச்சிடுச்சு!' },
  clawDone: { en: 'You won them all!', ta: 'எல்லாம் ஜெயிச்சிட்ட!' },
  clawRefill: { en: 'Refill', ta: 'மறுபடியும்' },
  heartsTab: { en: 'Catch Hearts', ta: 'ஹார்ட் பிடி' },
  memoryTab: { en: 'Memory', ta: 'மெமரி' },
  scratchTab: { en: 'Scratch', ta: 'ஸ்க்ராட்ச்' },
  wheelTab: { en: 'Spin', ta: 'ஸ்பின்' },
  puzzleTab: { en: 'Puzzle', ta: 'புதிர்' },
  heartsTitle: { en: 'Catch 29 hearts. Dodge the broken ones!', ta: '29 ஹார்ட் பிடி. உடைஞ்ச ஹார்ட்ட தவிர்!' },
  heartsHow: { en: 'Drag to move the basket', ta: 'கூடையை இழுத்து நகர்த்து' },
  heartsStart: { en: 'Start', ta: 'ஸ்டார்ட்' },
  heartsWin: { en: '29 hearts — all of them yours ♥', ta: '29 ஹார்ட்டும் உனக்கு தான் ♥' },
  heartsLose: { en: 'Oops! One more try?', ta: 'அச்சோ! இன்னொரு தடவை?' },
  memoryTitle: { en: 'Find the matching photos', ta: 'ஒரே மாதிரி ஃபோட்டோவை கண்டுபிடி' },
  moves: { en: 'Moves', ta: 'மூவ்ஸ்' },
  memoryWin: { en: 'Perfect match — just like us ♥', ta: 'பர்ஃபெக்ட் மேட்ச் — நம்மள மாதிரியே ♥' },
  scratchTitle: { en: 'Scratch the cards to see your surprise', ta: 'கார்டை ஸ்க்ராட்ச் பண்ணி சர்ப்ரைஸ பாரு' },
  scratchMe: { en: 'SCRATCH', ta: 'தேய்' },
  wheelTitle: { en: 'Spin for your birthday treat', ta: 'உன் பிறந்தநாள் ட்ரீட்டுக்கு சுத்து' },
  spin: { en: 'SPIN', ta: 'சுத்து' },
  wheelGot: { en: 'You won', ta: 'உனக்கு கிடைச்சது' },
  puzzleTitle: { en: 'Tap two pieces to swap them', ta: 'ரெண்டு பீஸ தொட்டு இடம் மாத்து' },
  puzzleWin: { en: 'Solved! We fit together perfectly ♥', ta: 'முடிஞ்சது! நாம சரியா பொருந்திட்டோம் ♥' },
  shuffle: { en: 'Shuffle', ta: 'கலக்கு' },
  peek: { en: 'Goal', ta: 'இலக்கு' },
  prizeOf: { en: 'Prize', ta: 'பரிசு' },
  close: { en: 'Close', ta: 'மூடு' },

  secretEye: { en: 'Top secret', ta: 'ரகசியம்' },
  secretTitle: { en: 'Only for you', ta: 'உனக்கு மட்டும்' },
  secretHint: { en: 'Enter our special number', ta: 'நம்ம ஸ்பெஷல் நம்பரை போடு' },

  letterEye: { en: 'From my heart', ta: 'என் மனசுல இருந்து' },
  letterTitle: { en: 'A letter for you', ta: 'உனக்கு ஒரு கடிதம்' },
  letterTap: { en: 'Tap to open', ta: 'திறக்க தொடு' },

  finaleSub: { en: 'Thank you for being born.<br/>Today, tomorrow and always — I’m with you.', ta: 'நீ பிறந்ததுக்கு நன்றி.<br/>இன்னைக்கும், நாளைக்கும், எப்பவும் — உன் கூடவே.' },
  celebrate: { en: 'Celebrate again', ta: 'மறுபடியும் கொண்டாடு' },
  replay: { en: 'Start again', ta: 'முதல்ல இருந்து' },
  sound: { en: 'Sound', ta: 'சவுண்ட்' },
  galEye: { en: 'Our album', ta: 'நம்ம ஆல்பம்' },
  galTitle: { en: 'Us, in pictures', ta: 'நம்ம நினைவுகள்' },
  galSub: { en: 'Drag the ring · tap any photo', ta: 'ரிங்கை இழு · எந்த ஃபோட்டோவையும் தொடு' },
  theEnd: { en: 'Happy birthday, my love ♥', ta: 'பிறந்தநாள் வாழ்த்துகள், என் அன்பே ♥' },
};

export const QUIZ = [
  {
    q: { en: 'How are we related?', ta: 'நாம என்ன உறவு?' },
    options: [
      { en: 'College friends', ta: 'காலேஜ் ஃப்ரெண்ட்ஸ்' },
      { en: 'Neighbours', ta: 'பக்கத்து வீட்டுக்காரங்க' },
      { en: 'Thai Maama ponnu', ta: 'தாய் மாமா பொண்ணு' },
      { en: 'Office colleagues', ta: 'ஆபீஸ் கலீக்ஸ்' },
    ],
    answer: 2,
  },
  {
    q: { en: 'Where did our first “Hi” happen?', ta: 'நம்ம முதல் “Hi” எங்க?' },
    options: [{ en: 'WhatsApp', ta: 'வாட்ஸ்அப்' }, { en: 'Facebook', ta: 'ஃபேஸ்புக்' }, { en: 'Instagram', ta: 'இன்ஸ்டாகிராம்' }, { en: 'In person', ta: 'நேர்ல' }],
    answer: 1,
  },
  {
    q: { en: 'What were we first?', ta: 'முதல்ல நாம என்னவா இருந்தோம்?' },
    options: [{ en: 'Enemies', ta: 'எதிரிகள்' }, { en: 'Strangers', ta: 'தெரியாதவங்க' }, { en: 'Friends', ta: 'ஃப்ரெண்ட்ஸ்' }, { en: 'Classmates', ta: 'கிளாஸ்மேட்ஸ்' }],
    answer: 2,
  },
  {
    q: { en: 'When did you propose?', ta: 'நீ எப்போ ப்ரொபோஸ் பண்ண?' },
    options: [{ en: 'Feb 14', ta: 'பிப் 14' }, { en: 'May 24', ta: 'மே 24' }, { en: 'May 26', ta: 'மே 26' }, { en: 'Dec 9', ta: 'டிச 9' }],
    answer: 1,
  },
  {
    q: { en: 'When did I say yes?', ta: 'நான் எப்போ “Yes” சொன்னேன்?' },
    options: [{ en: 'Same day', ta: 'அதே நாள்' }, { en: 'May 25', ta: 'மே 25' }, { en: 'May 26', ta: 'மே 26' }, { en: 'After a month', ta: 'ஒரு மாசம் கழிச்சு' }],
    answer: 2,
  },
  {
    q: { en: 'What is your favourite colour?', ta: 'உன் ஃபேவரைட் கலர் என்ன?' },
    options: [{ en: 'Black', ta: 'கருப்பு' }, { en: 'Purple', ta: 'பர்ப்பிள்' }, { en: 'Blue', ta: 'நீலம்' }, { en: 'Pink', ta: 'பிங்க்' }],
    answer: 1,
  },
  {
    q: { en: 'And my favourite colour?', ta: 'என் ஃபேவரைட் கலர்?' },
    options: [{ en: 'Pink', ta: 'பிங்க்' }, { en: 'Red', ta: 'சிவப்பு' }, { en: 'Purple', ta: 'பர்ப்பிள்' }, { en: 'Yellow', ta: 'மஞ்சள்' }],
    answer: 0,
  },
  {
    q: { en: 'Who pampers whom like a baby?', ta: 'யாரு யாரை குழந்தை மாதிரி பாத்துக்குறது?' },
    options: [{ en: 'I pamper you', ta: 'நான் உன்னை' }, { en: 'You pamper me', ta: 'நீ என்னை' }, { en: 'Nobody', ta: 'யாருமே இல்ல' }, { en: 'We just fight', ta: 'சண்டை தான் போடுவோம்' }],
    answer: 1,
  },
  {
    q: { en: 'What kind of couple are we?', ta: 'நாம எப்படிப்பட்ட ஜோடி?' },
    options: [{ en: 'Always fighting', ta: 'எப்பவும் சண்டை' }, { en: 'Quiet and happy', ta: 'அமைதியா, சந்தோஷமா' }, { en: 'Too much drama', ta: 'ஓவர் ட்ராமா' }, { en: 'Always busy', ta: 'எப்பவும் பிஸி' }],
    answer: 1,
  },
];

// ----- extra games -----
export const GAMES = {
  memory: [P(8), P(15), P(12), P(10), P(11), P(14)], // 6 photos -> 12 cards
  puzzle: P(8), // photo for the swap puzzle
  scratch: [
    { icon: '👕', en: 'Matching outfits for one day', ta: 'ஒரு நாள் நாம ரெண்டு பேரும் மேட்சிங் டிரஸ்' },
    { icon: '🎮', en: 'A full day of games — I won’t complain', ta: 'ஃபுல் டே கேம் விளையாடு — நான் திட்ட மாட்டேன்' },
    { icon: '😴', en: 'After marriage: sleep in late, no alarms', ta: 'கல்யாணத்துக்கு அப்புறம்: அலாரம் இல்லாம லேட்டா தூங்கு' },
  ],
  wheel: [
    { icon: '🍗', en: 'Biryani treat', ta: 'பிரியாணி ட்ரீட்' },
    { icon: '🚗', en: 'Long drive together', ta: 'சேர்ந்து லாங் டிரைவ்' },
    { icon: '🎮', en: 'Game night with me', ta: 'என் கூட கேம் நைட்' },
    { icon: '🍦', en: 'Ice cream date', ta: 'ஐஸ்கிரீம் டேட்' },
    { icon: '💆', en: 'A long head massage', ta: 'ஒரு நீளமான ஹெட் மசாஜ்' },
    { icon: '🌅', en: 'Sunset walk', ta: 'சூரியன் மறையும் நேரம் ஒரு வாக்' },
    { icon: '☕', en: 'Coffee and long talks', ta: 'காபியும் நீண்ட பேச்சும்' },
    { icon: '🎁', en: 'A surprise gift', ta: 'ஒரு சர்ப்ரைஸ் கிஃப்ட்' },
  ],
};

// Capsules in the claw machine — each one opens into a small note.
export const PRIZES = [
  { icon: '💜', label: { en: 'Why I love you', ta: 'உன்னை ஏன் பிடிக்கும்' }, text: { en: 'With you, I always feel safe.', ta: 'உன் கூட இருந்தா நான் எப்பவும் safe-ஆ ஃபீல் பண்றேன்.' } },
  { icon: '😊', label: { en: 'Why I love you', ta: 'உன்னை ஏன் பிடிக்கும்' }, text: { en: 'Your smile fixes my bad days.', ta: 'உன் சிரிப்பு என் bad day-ஐ சரி பண்ணிடும்.' } },
  { icon: '🍛', label: { en: 'Why I love you', ta: 'உன்னை ஏன் பிடிக்கும்' }, text: { en: 'You always ask if I have eaten.', ta: 'நான் சாப்பிட்டேனான்னு நீ எப்பவும் கேப்ப.' } },
  { icon: '🤍', label: { en: 'Why I love you', ta: 'உன்னை ஏன் பிடிக்கும்' }, text: { en: 'You care for everyone — not just me.', ta: 'என்னை மட்டும் இல்ல, எல்லாரையும் நீ அக்கறையா பாத்துக்குவ.' } },
  { icon: '🌙', label: { en: 'Why I love you', ta: 'உன்னை ஏன் பிடிக்கும்' }, text: { en: 'Quiet time with you is my favourite time.', ta: 'உன் கூட அமைதியா இருக்குற நேரம் தான் என் ஃபேவரைட்.' } },
  { icon: '🧸', label: { en: 'Why I love you', ta: 'உன்னை ஏன் பிடிக்கும்' }, text: { en: 'You pamper me like a little kid.', ta: 'என்னை ஒரு குழந்தை மாதிரி செல்லம் கொடுப்ப.' } },
  { icon: '🤗', label: { en: 'Bonus prize', ta: 'போனஸ் பரிசு' }, text: { en: 'One free hug. Valid forever.', ta: 'ஒரு ஃப்ரீ ஹக். எப்பவுமே valid.' } },
  { icon: '🏆', label: { en: 'Bonus prize', ta: 'போனஸ் பரிசு' }, text: { en: 'You win our next argument.', ta: 'அடுத்த சண்டையில நீ தான் ஜெயிப்ப.' } },
];

export const SECRET = {
  title: { en: 'You found it!', ta: 'கண்டுபிடிச்சிட்ட!' },
  message: { en: 'A few special coupons, only for you. No expiry. Use them anytime.', ta: 'உனக்கு மட்டும் சில ஸ்பெஷல் கூப்பன்கள். எக்ஸ்பைரி கிடையாது. எப்போ வேணாலும் யூஸ் பண்ணிக்கோ.' },
  coupons: [
    { icon: '🤗', en: 'Unlimited hugs', ta: 'அன்லிமிடெட் ஹக்ஸ்' },
    { icon: '🏍️', en: 'One long ride — you pick the place', ta: 'ஒரு லாங் ரைடு — இடம் நீ சொல்லு' },
    { icon: '🍕', en: 'Your favourite food — my treat', ta: 'உனக்கு பிடிச்ச சாப்பாடு — என் ட்ரீட்' },
    { icon: '🎬', en: 'Movie night — your choice', ta: 'மூவி நைட் — படம் நீ சொல்லு' },
    { icon: '🏳️', en: 'Win one argument, no questions', ta: 'ஒரு சண்டையில நீ ஜெயிச்சுக்கோ' },
    { icon: '💋', en: 'One surprise kiss', ta: 'ஒரு சர்ப்ரைஸ் கிஸ்' },
  ],
};

// Letter — one line per paragraph.
export const LETTER = {
  en: [
    'Happy birthday, Sudhan.',
    'You are the kindest person I know. You take care of me like a little kid, and you care for everyone around you.',
    'Thank you for being my best friend and my favourite person.',
    'I hope this year gives you everything you wish for.',
    'Love you, always.',
  ],
  ta: [
    'இனிய பிறந்தநாள் வாழ்த்துகள், சுதன்.',
    'எனக்கு தெரிஞ்சவங்கள்லயே நீ தான் ரொம்ப அன்பானவன். என்னை ஒரு குழந்தை மாதிரி பாத்துக்குவ, உன்னை சுத்தி இருக்குற எல்லாரையும் அக்கறையா பாத்துக்குவ.',
    'என் பெஸ்ட் ஃப்ரெண்டா, என் ஃபேவரைட் பர்சனா இருக்குறதுக்கு நன்றி.',
    'இந்த வருஷம் நீ ஆசைப்படுற எல்லாமே உனக்கு கிடைக்கணும்.',
    'எப்பவும் உன் கூடவே. லவ் யூ.',
  ],
};
export const SIGNATURE = { en: '— Yours, always ♥', ta: '— என்றும் உன்னவள் ♥' };
