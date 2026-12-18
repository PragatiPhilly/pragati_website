/**
 * Words for the two festival worlds (Saraswati Pujo, Boishakhi Adda). Everything
 * here is safe to edit: no code depends on the wording.
 *
 * `rites` is what the day usually holds. It is shown without times until the
 * committee's own schedule is saved in Admin → Pujo schedule, which replaces it.
 */
export type FestivalCopy = {
  title: string;
  titleBn: (year: number) => string;
  lead: string;
  register: string;
  aboutBn: string;
  about: string;
  quoteBn: string;
  quote: string;
  aboutText: string;
  dayBn: string;
  day: string;
  rites: { bn: string; en: string }[];
  stageBn: string;
  stage: string;
  stageTiles: { bn: string; en: string }[];
  feastBn: string;
  feast: string;
  feastText: string;
  /** files in public/menu/dishes */
  dishes: { img: string; name: string }[];
  comeBn: string;
  come: string;
  comeText: string;
  thanksBn: string;
  verseBn: string[];
  verse: string;
  joinBn: string;
  join: string;
  joinText: string;
  give: string;
};

const ABOUT_TEXT = "Formed in 1972, Pragati is among the oldest Bengali organizations on the East Coast, welcoming every neighbour, friend and stranger into the warmth of a Bengali household.";
const BN = "০১২৩৪৫৬৭৮৯";
export const bnDigits = (n: number | string) => String(n).replace(/\d/g, (d) => BN[+d]);

export const FESTIVALS: Record<"saraswati" | "boishakh", FestivalCopy> = {
  saraswati: {
    title: "White lotus, still water, first light",
    titleBn: (y) => `সরস্বতী পূজা ${bnDigits(y)}`,
    lead: "Touch the lake and it answers. She comes with the spring, and Bengali Philadelphia comes out to meet her.",
    register: "Register for Saraswati Pujo",
    aboutBn: "আমাদের লক্ষ্য, আমাদের পরিবার",
    about: "A community built on culture, compassion and continuity",
    quoteBn: "“যেখানে মা সরস্বতীর আশীর্বাদ, সেখানেই আমাদের বাড়ি।”",
    quote: "“Where Maa Saraswati’s blessing dwells, there we make our home.”",
    aboutText: ABOUT_TEXT,
    dayBn: "পুজোর নির্ঘণ্ট",
    day: "From first light to evening arati",
    rites: [
      { bn: "পূজা", en: "Pujo begins" },
      { bn: "পুষ্পাঞ্জলি", en: "Pushpanjali" },
      { bn: "হাতেখড়ি", en: "First letters" },
      { bn: "ভোগ", en: "Bhog for everyone" },
      { bn: "অনুষ্ঠান", en: "Songs, dance, poems" },
      { bn: "সন্ধ্যারতি", en: "Evening arati" },
    ],
    stageBn: "সাংস্কৃতিক অনুষ্ঠান",
    stage: "An evening in her name",
    stageTiles: [
      { bn: "গান", en: "Rabindrasangeet, adhunik, or the one your mother hums" },
      { bn: "নাচ", en: "Classical, folk, and the little ones’ group" },
      { bn: "আবৃত্তি", en: "Poems learned by heart, in any language you think in" },
      { bn: "হাতেখড়ি", en: "Chalk and slate for children writing their first letter" },
    ],
    feastBn: "পুজোর ভোগ",
    feast: "Bhog, floating your way",
    feastText: "Khichuri, labra, something fried and something sweet: the plate every Saraswati Pujo is remembered by. This year’s menu will be posted here.",
    dishes: [
      { img: "thakurbarir-khichuri", name: "Khichuri" },
      { img: "panchmisali-labra", name: "Labra" },
      { img: "beguni", name: "Beguni" },
      { img: "papad", name: "Papad" },
      { img: "tomato-khejur-chatni", name: "Chatni" },
      { img: "nolen-gurer-rosogolla", name: "Rosogolla" },
    ],
    comeBn: "এসো, মায়ের আঙিনায়",
    come: "You’re invited home.",
    comeText: "Wear something yellow. Bring the children, bring the books you want blessed, and leave them shut till tomorrow.",
    thanksBn: "ধন্যবাদ, প্রগতি পরিবার",
    verseBn: ["বীণাপুস্তকরঞ্জিতহস্তে", "ভগবতি ভারতি দেবি নমস্তে"],
    verse: "With veena and book in your hands, Devi Bharati, we bow to you.",
    joinBn: "প্রগতি পরিবারের অংশ হোন",
    join: "Become part of home, away from home.",
    joinText: "Membership opens member pricing on every event, our yearly magazine, the annual picnic, and a place to belong.",
    give: "Keep the lamps on the water lit.",
  },
  boishakh: {
    title: "A new year comes down the river",
    titleBn: (y) => `শুভ নববর্ষ ${bnDigits(y - 593)}`,
    lead: "New clothes, a red-bordered sari, a mela on the bank. Move your hand and the wind picks up.",
    register: "Register for Boishakhi Adda",
    aboutBn: "আমাদের ঘাট, আমাদের পাড়া",
    about: "From one river to another, since 1972",
    quoteBn: "“যেখানে চেনা মুখের ভিড়, সেখানেই নববর্ষ।”",
    quote: "“Where the familiar faces gather, that is where the new year begins.”",
    aboutText: ABOUT_TEXT,
    dayBn: "বৈশাখের প্রথম দিন",
    day: "The first day, drawn in rice paste",
    rites: [
      { bn: "প্রভাতী গান", en: "Songs to wake the year" },
      { bn: "হালখাতা", en: "A new book, opened with sweets" },
      { bn: "মেলা", en: "The mela" },
      { bn: "ভোজ", en: "New Year’s lunch" },
      { bn: "অনুষ্ঠান", en: "Songs, dance, poems" },
      { bn: "আড্ডা", en: "Adda, till the lights go out" },
    ],
    stageBn: "কালবৈশাখী",
    stage: "Then the storm comes, and so do the singers",
    stageTiles: [
      { bn: "গান", en: "The songs that call Boishakh in, sung together" },
      { bn: "নাচ", en: "Red and white saris, and the little ones’ group" },
      { bn: "আবৃত্তি", en: "Poems for a new year, in any language you think in" },
      { bn: "ব্যান্ড", en: "Bangla rock, for the ones at the back" },
    ],
    feastBn: "নববর্ষের ভোজ",
    feast: "New year, second helpings",
    feastText: "Fish, rice, something slow-cooked, and mango at the end of it. This year’s menu will be posted here.",
    dishes: [
      { img: "ilish-bhapa", name: "Ilish bhapa" },
      { img: "basmati-rice", name: "Bhaat" },
      { img: "mochar-chop", name: "Mochar chop" },
      { img: "mutton-kosha", name: "Kosha mangsho" },
      { img: "mango-chatni", name: "Aamer chatni" },
      { img: "mishti", name: "Mishti" },
    ],
    comeBn: "এসো, ঘাটে নৌকা বাঁধা",
    come: "There’s a place for you on the boat.",
    comeText: "Wear red and white, or whatever is newest. Bring the grandparents for the songs and the children for the mela.",
    thanksBn: "ধন্যবাদ, প্রগতি পরিবার",
    verseBn: ["পুরনো হিসেব মিটিয়ে দাও,", "নতুন খাতা খোলো।"],
    verse: "Settle the old accounts. Open a new book.",
    joinBn: "শুভ হালখাতা",
    join: "Write your family’s name in the new book",
    joinText: "On this day every shop in Bengal opens a fresh red ledger and feeds whoever walks in. Ours has a line waiting for you.",
    give: "Keep the lamps on the river lit.",
  },
};
