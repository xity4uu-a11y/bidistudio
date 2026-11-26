import { DEFAULT_BIDI_OPTIONS, fixBidiText } from './bidiFixer';
import type { RomanUrduOptions, RomanUrduResult, TransliterationToken } from './types';

export const DEFAULT_ROMAN_URDU_OPTIONS: RomanUrduOptions = {
  convertPunctuation: true,
  applyBidiIsolates: true,
};

/**
 * Curated offline dictionary of 260+ high-frequency everyday Urdu words,
 * creator/video/subtitle terms, pronouns, verbs, and postpositions.
 * All entries strictly use standard Urdu Unicode codepoints (U+06A9, U+06CC, U+06C1, U+06BA, U+06D2).
 */
export const ROMAN_URDU_DICTIONARY: Readonly<Record<string, string>> = {
  // Pronouns & demonstratives
  aap: 'آپ',
  ap: 'آپ',
  aapka: 'آپ کا',
  aapki: 'آپ کی',
  aapke: 'آپ کے',
  mein: 'میں',
  main: 'میں',
  mai: 'میں',
  mera: 'میرا',
  meri: 'میری',
  mere: 'میرے',
  hum: 'ہم',
  ham: 'ہم',
  humara: 'ہمارا',
  hamara: 'ہمارا',
  humari: 'ہماری',
  hamari: 'ہماری',
  humare: 'ہمارے',
  hamare: 'ہمارے',
  tum: 'تم',
  tumhara: 'تمہارا',
  tumhari: 'تمہاری',
  tumhare: 'تمہارے',
  woh: 'وہ',
  wo: 'وہ',
  yeh: 'یہ',
  ye: 'یہ',
  is: 'اس',
  iss: 'اس',
  us: 'اس',
  uss: 'اس',
  in: 'ان',
  un: 'ان',
  iska: 'اس کا',
  iski: 'اس کی',
  iske: 'اس کے',
  uska: 'اس کا',
  uski: 'اس کی',
  uske: 'اس کے',
  apna: 'اپنا',
  apni: 'اپنی',
  apne: 'اپنے',
  khud: 'خود',

  // Core verbs & auxiliaries
  hai: 'ہے',
  he: 'ہے',
  hain: 'ہیں',
  hen: 'ہیں',
  ho: 'ہو',
  hoon: 'ہوں',
  hun: 'ہوں',
  tha: 'تھا',
  thi: 'تھی',
  the: 'تھے',
  thay: 'تھے',
  hoga: 'ہوگا',
  hogi: 'ہوگی',
  honge: 'ہوں گے',
  hona: 'ہونا',
  hota: 'ہوتا',
  hoti: 'ہوتی',
  hote: 'ہوتے',
  hua: 'ہوا',
  hui: 'ہوئی',
  hue: 'ہوئے',
  kar: 'کر',
  karo: 'کرو',
  karein: 'کریں',
  karen: 'کریں',
  karna: 'کرنا',
  karta: 'کرتا',
  karti: 'کرتی',
  karte: 'کرتے',
  kiya: 'کیا',
  kya: 'کیا',
  raha: 'رہا',
  rahi: 'رہی',
  rahe: 'رہے',
  rahein: 'رہیں',
  sakta: 'سکتا',
  sakti: 'سکتی',
  sakte: 'سکتے',
  chahiye: 'چاہیے',
  chahie: 'چاہیے',
  chahta: 'چاہتا',
  chahti: 'چاہتی',
  chahte: 'چاہتے',
  jana: 'جانا',
  jata: 'جاتا',
  jati: 'جاتی',
  jate: 'جاتے',
  gaya: 'گیا',
  gayi: 'گئی',
  gaye: 'گئے',
  aana: 'آنا',
  aata: 'آتا',
  aati: 'آتی',
  aate: 'آتے',
  aaya: 'آیا',
  aayi: 'آئی',
  aaye: 'آئے',
  dena: 'دینا',
  deta: 'دیتا',
  deti: 'دیتی',
  dete: 'دیتے',
  diya: 'دیا',
  lena: 'لینا',
  leta: 'لیتا',
  leti: 'لیتی',
  lete: 'لیتے',
  liya: 'لیا',
  milna: 'ملنا',
  milta: 'ملتا',
  milti: 'ملتی',
  milte: 'ملتے',
  mila: 'ملا',
  dekhna: 'دیکھنا',
  dekhein: 'دیکھیں',
  dekhen: 'دیکھیں',
  dekho: 'دیکھو',
  dekha: 'دیکھا',
  sunna: 'سننا',
  suno: 'سنو',
  sunein: 'سنیں',
  likhna: 'لکھنا',
  likhein: 'لکھیں',
  likha: 'لکھا',
  parhna: 'پڑھنا',
  parhein: 'پڑھیں',
  parha: 'پڑھا',
  samajhna: 'سمجھنا',
  samajh: 'سمجھ',
  samjha: 'سمجھا',
  banana: 'بنانا',
  banayein: 'بنائیں',
  banaya: 'بنایا',
  seekhna: 'سیکھنا',
  sikhna: 'سیکھنا',
  seekhein: 'سیکھیں',
  seekhenge: 'سیکھیں گے',
  sikhana: 'سکھانا',
  batana: 'بتانا',
  batayein: 'بتائیں',
  bataya: 'بتایا',
  bolna: 'بولنا',
  kehna: 'کہنا',
  kaha: 'کہا',
  sochna: 'سوچنا',
  chalna: 'چلنا',
  chalayein: 'چلائیں',
  rukna: 'رکنا',
  rakhna: 'رکھنا',
  kholna: 'کھولنا',
  bhejna: 'بھیجنا',
  lagana: 'لگانا',
  nikalna: 'نکالنا',
  badalna: 'بدلنا',
  dhoondna: 'ڈھونڈنا',
  khana: 'کھانا',
  peena: 'پینا',

  // Postpositions, conjunctions & particles
  ka: 'کا',
  ki: 'کی',
  ke: 'کے',
  ko: 'کو',
  se: 'سے',
  say: 'سے',
  par: 'پر',
  pe: 'پہ',
  per: 'پر',
  tak: 'تک',
  bhi: 'بھی',
  hi: 'ہی',
  toh: 'تو',
  to: 'تو',
  aur: 'اور',
  or: 'اور',
  ya: 'یا',
  lekin: 'لیکن',
  magar: 'مگر',
  agar: 'اگر',
  kyun: 'کیوں',
  kyon: 'کیوں',
  kyunki: 'کیونکہ',
  kyunke: 'کیونکہ',
  phir: 'پھر',
  nahi: 'نہیں',
  nahin: 'نہیں',
  na: 'نہ',
  mat: 'مت',
  ji: 'جی',
  haan: 'ہاں',
  han: 'ہاں',
  bilkul: 'بالکل',
  sirf: 'صرف',
  bas: 'بس',
  zaroor: 'ضرور',
  zaroori: 'ضروری',
  shayad: 'شاید',
  wala: 'والا',
  wali: 'والی',
  wale: 'والے',
  liye: 'لیے',
  lie: 'لیے',
  saath: 'ساتھ',
  sath: 'ساتھ',
  baghair: 'بغیر',
  baad: 'بعد',
  pehle: 'پہلے',
  pehlay: 'پہلے',
  andar: 'اندر',
  bahar: 'باہر',
  upar: 'اوپر',
  neeche: 'نیچے',
  paas: 'پاس',
  door: 'دور',
  samne: 'سامنے',
  peeche: 'پیچھے',
  beech: 'بیچ',
  taraf: 'طرف',
  wajah: 'وجہ',
  tarah: 'طرح',
  jaisa: 'جیسا',
  jaisi: 'جیسی',
  jaise: 'جیسے',

  // Question words & time/place adverbs
  kaise: 'کیسے',
  kaisay: 'کیسے',
  kaisa: 'کیسا',
  kaisi: 'کیسی',
  kab: 'کب',
  kahan: 'کہاں',
  kaun: 'کون',
  kon: 'کون',
  kitna: 'کتنا',
  kitni: 'کتنی',
  kitne: 'کتنے',
  jab: 'جب',
  tab: 'تب',
  jahan: 'جہاں',
  wahan: 'وہاں',
  yahan: 'یہاں',
  ab: 'اب',
  abhi: 'ابھی',
  aaj: 'آج',
  aj: 'آج',
  kal: 'کل',
  parso: 'پرسوں',
  subah: 'صبح',
  shaam: 'شام',
  raat: 'رات',
  din: 'دن',
  waqt: 'وقت',
  saal: 'سال',
  mahina: 'مہینہ',
  hafta: 'ہفتہ',
  ghanta: 'گھنٹہ',
  minute: 'منٹ',
  hamesha: 'ہمیشہ',
  kabhi: 'کبھی',
  roz: 'روز',
  rozana: 'روزانہ',

  // Greetings & expressions
  salam: 'سلام',
  salaam: 'سلام',
  assalam: 'السلام',
  assalamualaikum: 'السلام علیکم',
  walaikum: 'وعلیکم',
  khuda: 'خدا',
  allah: 'اللہ',
  hafiz: 'حافظ',
  shukriya: 'شکریہ',
  meherbani: 'مہربانی',
  mehrbani: 'مہربانی',
  maaf: 'معاف',
  khush: 'خوش',
  khushamdeed: 'خوش آمدید',
  mubarak: 'مبارک',
  inshallah: 'ان شاء اللہ',
  mashallah: 'ما شاء اللہ',
  subhanallah: 'سبحان اللہ',
  alhamdulillah: 'الحمد للہ',

  // Adjectives & quantifiers
  bahut: 'بہت',
  bohat: 'بہت',
  bohot: 'بہت',
  zyada: 'زیادہ',
  ziyada: 'زیادہ',
  kam: 'کم',
  thora: 'تھوڑا',
  thori: 'تھوڑی',
  sab: 'سب',
  sabhi: 'سبھی',
  kuch: 'کچھ',
  koi: 'کوئی',
  har: 'ہر',
  theek: 'ٹھیک',
  thik: 'ٹھیک',
  acha: 'اچھا',
  accha: 'اچھا',
  achi: 'اچھی',
  achay: 'اچھے',
  ache: 'اچھے',
  behtar: 'بہتر',
  behtareen: 'بہترین',
  bura: 'برا',
  bara: 'بڑا',
  bari: 'بڑی',
  bare: 'بڑے',
  chota: 'چھوٹا',
  choti: 'چھوٹی',
  chote: 'چھوٹے',
  naya: 'نیا',
  nayi: 'نئی',
  naye: 'نئے',
  purana: 'پرانا',
  purani: 'پرانی',
  mushkil: 'مشکل',
  asan: 'آسان',
  aasan: 'آسان',
  sahih: 'صحیح',
  sahi: 'صحیح',
  durust: 'درست',
  ghalat: 'غلط',
  galat: 'غلط',
  seedha: 'سیدھا',
  ulta: 'الٹا',
  mukammal: 'مکمل',
  adhoora: 'ادھورا',
  khoobsurat: 'خوب‌صورت',
  khubsurat: 'خوب‌صورت',
  saaf: 'صاف',
  tez: 'تیز',
  ahista: 'آہستہ',
  muft: 'مفت',
  azaad: 'آزاد',
  azad: 'آزاد',
  khula: 'کھلا',
  band: 'بند',
  zaroorat: 'ضرورت',
  khaas: 'خاص',
  aam: 'عام',

  // Everyday nouns, languages, regions & creator/studio vocabulary
  pakistan: 'پاکستان',
  pakistani: 'پاکستانی',
  lahore: 'لاہور',
  karachi: 'کراچی',
  islamabad: 'اسلام آباد',
  peshawar: 'پشاور',
  quetta: 'کوئٹہ',
  multan: 'ملتان',
  urdu: 'اردو',
  arabi: 'عربی',
  farsi: 'فارسی',
  angrezi: 'انگریزی',
  zaban: 'زبان',
  zuban: 'زبان',
  alfaz: 'الفاظ',
  lafz: 'لفظ',
  jumla: 'جملہ',
  jumle: 'جملے',
  tarjuma: 'ترجمہ',
  tehreer: 'تحریر',
  likhai: 'لکھائی',
  dost: 'دوست',
  dosto: 'دوستو',
  doston: 'دوستوں',
  bhai: 'بھائی',
  behan: 'بہن',
  log: 'لوگ',
  logon: 'لوگوں',
  insaan: 'انسان',
  ghar: 'گھر',
  shahar: 'شہر',
  mulk: 'ملک',
  dunya: 'دنیا',
  duniya: 'دنیا',
  kaam: 'کام',
  baat: 'بات',
  baatein: 'باتیں',
  kitab: 'کتاب',
  kitabein: 'کتابیں',
  qalam: 'قلم',
  kaghaz: 'کاغذ',
  safha: 'صفحہ',
  masla: 'مسئلہ',
  masail: 'مسائل',
  hal: 'حل',
  tareeqa: 'طریقہ',
  tariqa: 'طریقہ',
  nizam: 'نظام',
  faida: 'فائدہ',
  nuqsan: 'نقصان',
  qimat: 'قیمت',
  qeemat: 'قیمت',
  madad: 'مدد',
  shuru: 'شروع',
  khatam: 'ختم',
  sawal: 'سوال',
  jawab: 'جواب',
  misal: 'مثال',
  natija: 'نتیجہ',
  khabar: 'خبر',
  kahani: 'کہانی',
  tasveer: 'تصویر',
  awaaz: 'آواز',
  awaz: 'آواز',
  rang: 'رنگ',
  dil: 'دل',
  jaan: 'جان',
  zindagi: 'زندگی',
  khushi: 'خوشی',
  khayal: 'خیال',
  khayaal: 'خیال',
  bayan: 'بیان',
  hayat: 'حیات',
  mohabbat: 'محبت',
  pyar: 'پیار',
  umeed: 'امید',
  yaqeen: 'یقین',
  sach: 'سچ',
  jhooth: 'جھوٹ',
  ilm: 'علم',
  taleem: 'تعلیم',
  koshish: 'کوشش',
  mehnat: 'محنت',
  kamyabi: 'کامیابی',
  sabr: 'صبر',
  dua: 'دعا',
  safar: 'سفر',
  manzil: 'منزل',
  raasta: 'راستہ',
  rasta: 'راستہ',
  pani: 'پانی',
  chai: 'چائے',
  barish: 'بارش',
  mausam: 'موسم',
  video: 'ویڈیو',
  videos: 'ویڈیوز',
  channel: 'چینل',
  subtitles: 'سب ٹائٹلز',
  subtitle: 'سب ٹائٹل',
  caption: 'کیپشن',
  captions: 'کیپشنز',
  file: 'فائل',
  font: 'فونٹ',
  nastaliq: 'نستعلیق',
  computer: 'کمپیوٹر',
  mobile: 'موبائل',
  internet: 'انٹرنیٹ',
  software: 'سافٹ ویئر',
  screen: 'اسکرین',
  button: 'بٹن',

  // Numbers
  ek: 'ایک',
  aik: 'ایک',
  do: 'دو',
  teen: 'تین',
  chaar: 'چار',
  char: 'چار',
  paanch: 'پانچ',
  panch: 'پانچ',
  chhe: 'چھ',
  saat: 'سات',
  aath: 'آٹھ',
  nau: 'نو',
  das: 'دس',
  sau: 'سو',
  hazaar: 'ہزار',
  hazar: 'ہزار',
  lakh: 'لاکھ',
  crore: 'کروڑ',
  pehla: 'پہلا',
  pehli: 'پہلی',
  doosra: 'دوسرا',
  doosri: 'دوسری',
  teesra: 'تیسرا',
  aakhri: 'آخری',
};

const DIGRAPH_MAP: ReadonlyArray<readonly [string, string]> = [
  ['kh', 'خ'],
  ['gh', 'غ'],
  ['sh', 'ش'],
  ['ch', 'چ'],
  ['ph', 'پھ'],
  ['th', 'تھ'],
  ['bh', 'بھ'],
  ['dh', 'دھ'],
  ['jh', 'جھ'],
  ['zh', 'ژ'],
  ['ng', 'نگ'],
  ['ck', 'ک'],
];

const SINGLE_CONSONANT_MAP: Readonly<Record<string, string>> = {
  b: 'ب',
  p: 'پ',
  t: 'ت',
  j: 'ج',
  d: 'د',
  r: 'ر',
  z: 'ز',
  s: 'س',
  f: 'ف',
  q: 'ق',
  k: 'ک',
  g: 'گ',
  l: 'ل',
  m: 'م',
  n: 'ن',
  w: 'و',
  v: 'و',
  h: 'ہ',
  y: 'ی',
  c: 'ک',
  x: 'کس',
};

const PRESERVE_LTR_WORD_RE =
  /^(?:https?:\/\/\S+|www\.\S+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[@#][A-Za-z0-9_.-]+|[0-9]+(?:[.,:/-][0-9]+)*%?|[$€£¥₹][0-9.,]+|[A-Z]{2,}[0-9]*)$/;

export function transliterateWordByRules(rawWord: string): string {
  const word = rawWord.toLowerCase();
  if (!word) return '';

  // Handle common Urdu plural/nasalized endings before character loop
  let working = word;
  let suffix = '';
  if (working.length > 4 && working.endsWith('ein')) {
    working = working.slice(0, -3);
    suffix = 'یں';
  } else if (working.length > 4 && working.endsWith('ain')) {
    working = working.slice(0, -3);
    suffix = 'یں';
  } else if (working.length > 4 && working.endsWith('oon')) {
    working = working.slice(0, -3);
    suffix = 'وں';
  } else if (working.length > 4 && working.endsWith('aan')) {
    working = working.slice(0, -3);
    suffix = 'اں';
  } else if (working.length > 3 && working.endsWith('ay')) {
    working = working.slice(0, -2);
    suffix = 'ے';
  } else if (working.length > 3 && working.endsWith('ey')) {
    working = working.slice(0, -2);
    suffix = 'ے';
  }

  let out = '';
  let i = 0;

  while (i < working.length) {
    const remaining = working.slice(i);
    const isStart = i === 0;
    const isEnd = i === working.length - 1;

    // 1. Long vowels & diphthongs
    if (remaining.startsWith('aa')) {
      out += isStart ? 'آ' : 'ا';
      i += 2;
      continue;
    }
    if (remaining.startsWith('ee') || remaining.startsWith('ii')) {
      out += isStart ? 'ای' : 'ی';
      i += 2;
      continue;
    }
    if (remaining.startsWith('oo') || remaining.startsWith('uu')) {
      out += isStart ? 'او' : 'و';
      i += 2;
      continue;
    }
    if (remaining.startsWith('ai') || remaining.startsWith('ei')) {
      if (isStart) out += 'ای';
      else if (i + 2 === working.length && !suffix) out += 'ے';
      else out += 'ی';
      i += 2;
      continue;
    }
    if (remaining.startsWith('au') || remaining.startsWith('ou') || remaining.startsWith('aw')) {
      out += isStart ? 'او' : 'و';
      i += 2;
      continue;
    }

    // 2. Consonant digraphs
    let matchedDigraph = false;
    for (const [latin, urdu] of DIGRAPH_MAP) {
      if (remaining.startsWith(latin)) {
        out += urdu;
        i += latin.length;
        matchedDigraph = true;
        break;
      }
    }
    if (matchedDigraph) continue;

    // 3. Doubled identical consonants collapse to a single Urdu letter (shadda is typically unwritten)
    const ch = working[i];
    if (i + 1 < working.length && working[i + 1] === ch && SINGLE_CONSONANT_MAP[ch]) {
      out += SINGLE_CONSONANT_MAP[ch];
      i += 2;
      continue;
    }

    // 4. Single vowels (abjad-aware: medial short 'a' is omitted)
    if (ch === 'a') {
      if (isStart) out += 'ا';
      else if (isEnd && !suffix) out += 'ا';
      i += 1;
      continue;
    }
    if (ch === 'e') {
      if (isStart) out += 'ا';
      else if (isEnd && !suffix) out += 'ے';
      else out += 'ی';
      i += 1;
      continue;
    }
    if (ch === 'i') {
      if (isStart) out += 'ا';
      else out += 'ی';
      i += 1;
      continue;
    }
    if (ch === 'o' || ch === 'u') {
      if (isStart) out += 'او';
      else out += 'و';
      i += 1;
      continue;
    }

    // 5. Single consonants
    if (SINGLE_CONSONANT_MAP[ch]) {
      out += SINGLE_CONSONANT_MAP[ch];
      i += 1;
      continue;
    }

    // Pass through non-Latin characters untouched
    out += ch;
    i += 1;
  }

  return `${out}${suffix}`;
}

function mapPunctuation(raw: string, convert: boolean): string {
  if (!convert) return raw;
  return raw
    .replace(/\?/g, '؟')
    .replace(/,/g, '،')
    .replace(/;/g, '؛')
    .replace(/\./g, '۔');
}

export function transliterateRomanUrdu(
  input: string,
  partialOptions?: Partial<RomanUrduOptions>,
): RomanUrduResult {
  const options: RomanUrduOptions = {
    ...DEFAULT_ROMAN_URDU_OPTIONS,
    ...partialOptions,
  };

  // Tokenize preserving:
  // 1) [Bracketed English literal] -> keeps literal English inside Urdu text
  // 2) URLs / emails / handles
  // 3) Whitespace runs
  // 4) Latin/alphanumeric words (including hyphenated compounds like "Assalam-o-Alaikum")
  // 5) Punctuation / other symbols
  const tokenRe =
    /(\[[^\]]+\]|https?:\/\/\S+|www\.\S+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[@#][A-Za-z0-9_.-]+|\s+|[A-Za-z]+(?:-[A-Za-z]+)*|[0-9]+(?:[.,:/-][0-9]+)*%?|[^\sA-Za-z0-9]+)/g;

  const rawTokens = input.match(tokenRe) ?? [];
  const tokens: TransliterationToken[] = [];
  let dictionaryHits = 0;
  let ruleHits = 0;
  let preservedTokens = 0;

  for (const raw of rawTokens) {
    if (/^\s+$/.test(raw)) {
      tokens.push({ source: raw, output: raw, method: 'whitespace' });
      continue;
    }

    // Explicit bracket escape: "[Premiere Pro]" -> "Premiere Pro" preserved as LTR
    if (raw.startsWith('[') && raw.endsWith(']') && raw.length > 2) {
      const literal = raw.slice(1, -1);
      preservedTokens += 1;
      tokens.push({ source: raw, output: literal, method: 'preserved-ltr' });
      continue;
    }

    if (PRESERVE_LTR_WORD_RE.test(raw)) {
      preservedTokens += 1;
      tokens.push({ source: raw, output: raw, method: 'preserved-ltr' });
      continue;
    }

    // Punctuation-only token
    if (!/[A-Za-z]/.test(raw)) {
      tokens.push({
        source: raw,
        output: mapPunctuation(raw, options.convertPunctuation),
        method: 'punctuation',
      });
      continue;
    }

    const lower = raw.toLowerCase();

    // Special greeting compound
    if (lower === 'assalam-o-alaikum' || lower === 'assalam-u-alaikum') {
      dictionaryHits += 1;
      tokens.push({ source: raw, output: 'السلام علیکم', method: 'dictionary' });
      continue;
    }

    // Hyphenated Roman-Urdu compound (e.g. "khush-amdeed", "wazeer-e-azam")
    if (lower.includes('-')) {
      const parts = lower.split('-');
      const translatedParts = parts.map((part) => {
        if (part === 'o') return 'و';
        if (part === 'e') return 'ِ';
        if (ROMAN_URDU_DICTIONARY[part]) {
          dictionaryHits += 1;
          return ROMAN_URDU_DICTIONARY[part];
        }
        ruleHits += 1;
        return transliterateWordByRules(part);
      });
      const joined = translatedParts.join(' ').replace(/\s+ِ\s+/g, 'ِ ');
      tokens.push({ source: raw, output: joined, method: 'phonetic-rule' });
      continue;
    }

    const dictMatch = ROMAN_URDU_DICTIONARY[lower];
    if (dictMatch) {
      dictionaryHits += 1;
      tokens.push({ source: raw, output: dictMatch, method: 'dictionary' });
      continue;
    }

    ruleHits += 1;
    tokens.push({
      source: raw,
      output: transliterateWordByRules(raw),
      method: 'phonetic-rule',
    });
  }

  let output = tokens.map((t) => t.output).join('');
  if (options.applyBidiIsolates && output.trim().length > 0) {
    output = fixBidiText(output, {
      ...DEFAULT_BIDI_OPTIONS,
      mode: 'isolates',
    }).text;
  }

  return {
    text: output,
    tokens,
    dictionaryHits,
    ruleHits,
    preservedTokens,
  };
}
