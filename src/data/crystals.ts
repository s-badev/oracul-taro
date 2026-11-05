export type Intention = "любов" | "защита" | "изобилие" | "спокойствие" | "фокус" | "сън";
export const INTENTIONS: Intention[] = ["любов", "защита", "изобилие", "спокойствие", "фокус", "сън"];

export type GemShape = "point" | "tumble" | "cluster" | "wand" | "cube";

export interface Crystal {
  slug: string;
  name: string;
  chakras: string[];
  intentions: Intention[];
  zodiac: string;
  hardness: string;
  waterSafe: boolean;
  /** Illustration colours (light, dark) */
  hue: [string, string];
  shape: GemShape;
  description: string;
  cleanse: string;
  avoid: string;
  affirmation: string;
}

const W_OK = "Изплакни за кратко под хладка течаща вода, после го остави на лунна светлина за една нощ.";
const W_NO = "Почисти с дим от билки, звук на камбанка или като го оставиш върху селенитова плочка за нощта.";

export const CRYSTALS: Crystal[] = [
  { slug: "ametist", name: "Аметист", chakras: ["Корона", "Трето око"], intentions: ["спокойствие", "сън"], zodiac: "Риби, Водолей", hardness: "7", waterSafe: true, hue: ["#b79bd1", "#5d3f7a"], shape: "cluster", description: "Камъкът на тихия ум. Дълбокият му цвят напомня здрач — часът, в който мислите се успокояват и идва яснотата.", cleanse: W_OK, avoid: "Продължително пряко слънце — цветът избледнява.", affirmation: "Умът ми е тих, а сърцето ми — ясно." },
  { slug: "rozov-kvarc", name: "Розов кварц", chakras: ["Сърце"], intentions: ["любов", "спокойствие"], zodiac: "Телец, Везни", hardness: "7", waterSafe: true, hue: ["#f2c9cf", "#c98591"], shape: "tumble", description: "Камък на нежността — към другите и преди всичко към себе си. Носи мекота в дни на напрежение.", cleanse: W_OK, avoid: "Силно слънце и резки температурни промени.", affirmation: "Заслужавам любовта, която давам." },
  { slug: "planinski-kristal", name: "Планински кристал", chakras: ["Корона", "Всички"], intentions: ["фокус", "защита"], zodiac: "Всички знаци", hardness: "7", waterSafe: true, hue: ["#f4f4ef", "#bfc6c4"], shape: "point", description: "Прозрачен като чиста вода, той е „усилвателят“ сред камъните — помага намерението да остане ясно.", cleanse: W_OK, avoid: "Удари — върхът лесно се отчупва.", affirmation: "Виждам ясно и действам с намерение." },
  { slug: "citrin", name: "Цитрин", chakras: ["Слънчев сплит"], intentions: ["изобилие", "фокус"], zodiac: "Близнаци, Лъв", hardness: "7", waterSafe: true, hue: ["#f3d27a", "#c08a2a"], shape: "point", description: "Слънчев и топъл, цитринът е камъкът на увереността и на тихото изобилие, което идва от собствените ни усилия.", cleanse: W_OK, avoid: "Дълго пряко слънце.", affirmation: "Отворен/а съм за доброто, което идва." },
  { slug: "obsidian", name: "Обсидиан", chakras: ["Корен"], intentions: ["защита"], zodiac: "Скорпион, Козирог", hardness: "5–5,5", waterSafe: true, hue: ["#4a4a4a", "#111111"], shape: "tumble", description: "Вулканично стъкло, огледално черно. Помага да погледнем честно към сенките си и да стъпим здраво на земята.", cleanse: W_OK, avoid: "Удари — чупи се като стъкло, с остри ръбове.", affirmation: "Стъпвам здраво и гледам смело." },
  { slug: "selenit", name: "Селенит", chakras: ["Корона"], intentions: ["спокойствие", "сън"], zodiac: "Рак, Телец", hardness: "2", waterSafe: false, hue: ["#f6f3ea", "#d9d2c0"], shape: "wand", description: "Мек, копринено бял и светъл като лунен лъч. Традиционно се използва за почистване на пространство и други камъни.", cleanse: "Не се нуждае от почистване — оставяй го на лунна светлина, ако желаеш.", avoid: "Вода и влага — разтваря се и губи блясъка си.", affirmation: "В мен има място за светлина." },
  { slug: "labradorit", name: "Лабрадорит", chakras: ["Трето око", "Гърло"], intentions: ["защита", "фокус"], zodiac: "Лъв, Стрелец", hardness: "6–6,5", waterSafe: true, hue: ["#7c8c95", "#2f4a5a"], shape: "tumble", description: "Сив на пръв поглед, той пламва в синьо и злато, когато го завъртиш. Камък на скритите възможности.", cleanse: W_OK, avoid: "Препарати и продължително накисване.", affirmation: "Доверявам се на скритата си светлина." },
  { slug: "tigrovo-oko", name: "Тигрово око", chakras: ["Слънчев сплит", "Сакрална"], intentions: ["фокус", "защита", "изобилие"], zodiac: "Лъв, Козирог", hardness: "7", waterSafe: true, hue: ["#c8913e", "#6b4419"], shape: "tumble", description: "Златисти ивици, които се движат като светлина по козина. Камък на смелостта и практичната решителност.", cleanse: W_OK, avoid: "Агресивни почистващи препарати.", affirmation: "Действам смело и спокойно." },
  { slug: "malahit", name: "Малахит", chakras: ["Сърце"], intentions: ["защита", "любов"], zodiac: "Скорпион, Козирог", hardness: "3,5–4", waterSafe: false, hue: ["#3fa877", "#0f5a3a"], shape: "tumble", description: "Наситено зелен с концентрични кръгове. Свързва се с промяната и защитата на сърцето. Работи се с полиран камък.", cleanse: W_NO, avoid: "Вода, сол и киселини. Не прави еликсири и не шлифовай — прахът е токсичен.", affirmation: "Приемам промяната с отворено сърце." },
  { slug: "pirit", name: "Пирит", chakras: ["Слънчев сплит"], intentions: ["изобилие", "защита"], zodiac: "Лъв", hardness: "6–6,5", waterSafe: false, hue: ["#d6c27a", "#7f6a2b"], shape: "cube", description: "„Златото на глупците“ — кубичен и блестящ. Символ на инициатива и на трудолюбие, което носи плодове.", cleanse: W_NO, avoid: "Вода и влага — окислява се и ръждясва.", affirmation: "Моят труд създава стойност." },
  { slug: "gematit", name: "Хематит", chakras: ["Корен"], intentions: ["защита", "фокус"], zodiac: "Овен, Водолей", hardness: "5,5–6,5", waterSafe: false, hue: ["#8e9196", "#2b2d31"], shape: "tumble", description: "Тежък, металически сив. Свързва се със заземяване и вътрешна устойчивост в разпилени дни.", cleanse: W_NO, avoid: "Вода — може да ръждясва.", affirmation: "Тук съм. Стабилен/на съм." },
  { slug: "lunen-kamak", name: "Лунен камък", chakras: ["Сакрална", "Корона"], intentions: ["сън", "спокойствие", "любов"], zodiac: "Рак, Везни", hardness: "6–6,5", waterSafe: true, hue: ["#eef0f2", "#a9b6c6"], shape: "tumble", description: "Млечен, с плаващо синкаво сияние. Камък на циклите, сънищата и интуицията.", cleanse: W_OK, avoid: "Удари и рязка смяна на температурата.", affirmation: "Следвам своя естествен ритъм." },
  { slug: "akvamarin", name: "Аквамарин", chakras: ["Гърло"], intentions: ["спокойствие"], zodiac: "Риби, Овен", hardness: "7,5–8", waterSafe: true, hue: ["#bfe3e6", "#5a9da8"], shape: "point", description: "Цветът на морска плитчина. Свързва се с ясна, спокойна реч и с усещането за простор.", cleanse: W_OK, avoid: "Дълго пряко слънце.", affirmation: "Говоря истината си спокойно." },
  { slug: "karneol", name: "Карнеол", chakras: ["Сакрална"], intentions: ["фокус", "изобилие"], zodiac: "Дева, Лъв", hardness: "7", waterSafe: true, hue: ["#e8874a", "#9c3a17"], shape: "tumble", description: "Топъл оранжев халцедон. Камък на творческата енергия и на желанието да започнеш.", cleanse: W_OK, avoid: "Няма особени ограничения.", affirmation: "Творческата ми сила тече свободно." },
  { slug: "sodalit", name: "Содалит", chakras: ["Гърло", "Трето око"], intentions: ["фокус", "спокойствие"], zodiac: "Стрелец", hardness: "5,5–6", waterSafe: true, hue: ["#4e6bb0", "#1d2c5c"], shape: "tumble", description: "Тъмносин с бели жилки. Свързва се с логиката, ученето и ясното изразяване на мисълта.", cleanse: "Кратко изплакване под вода, без накисване.", avoid: "Продължително стоене във вода.", affirmation: "Мислите ми са подредени и ясни." },
  { slug: "turmalin", name: "Черен турмалин", chakras: ["Корен"], intentions: ["защита"], zodiac: "Козирог", hardness: "7–7,5", waterSafe: true, hue: ["#4b4b52", "#0e0e12"], shape: "wand", description: "Ивичести черни кристали. Традиционен камък-пазител, свързван с усещане за лични граници.", cleanse: W_OK, avoid: "Удари — трошлив е по ивиците.", affirmation: "Пазя енергията си с лекота." },
  { slug: "aventurin", name: "Зелен авантюрин", chakras: ["Сърце"], intentions: ["изобилие", "любов"], zodiac: "Телец", hardness: "6,5–7", waterSafe: true, hue: ["#8fcf9c", "#2f7d48"], shape: "tumble", description: "Нежно зелен, с фини проблясъци. Наричат го „камъка на възможностите“ и на добрия шанс.", cleanse: W_OK, avoid: "Дълго пряко слънце.", affirmation: "Възможностите ме намират." },
  { slug: "lapis", name: "Лапис лазули", chakras: ["Трето око", "Гърло"], intentions: ["фокус"], zodiac: "Стрелец, Везни", hardness: "5–5,5", waterSafe: false, hue: ["#3653a8", "#142464"], shape: "tumble", description: "Синьото на средновековните ръкописи, със златни искри на пирит. Камък на мъдростта и истината.", cleanse: W_NO, avoid: "Вода, пот и препарати — губи блясък.", affirmation: "Търся мъдростта и я намирам." },
  { slug: "fluorit", name: "Флуорит", chakras: ["Трето око", "Сърце"], intentions: ["фокус"], zodiac: "Риби, Козирог", hardness: "4", waterSafe: false, hue: ["#9fd6c4", "#6a5aa8"], shape: "cube", description: "Ивици в зелено и лилаво. Свързва се с подредения ум и концентрацията при учене.", cleanse: W_NO, avoid: "Вода, слънце и удари — мек е и се цепи лесно.", affirmation: "Съсредоточен/а съм и спокоен/на." },
  { slug: "yaspis", name: "Червен яспис", chakras: ["Корен", "Сакрална"], intentions: ["защита", "изобилие"], zodiac: "Овен, Скорпион", hardness: "6,5–7", waterSafe: true, hue: ["#c4523c", "#6e1f15"], shape: "tumble", description: "Цветът на червената пръст. Камък на издръжливостта и стабилната енергия за дълги задачи.", cleanse: W_OK, avoid: "Няма особени ограничения.", affirmation: "Имам сили за пътя си." },
];

export const CHAKRA_NAMES = ["Корен", "Сакрална", "Слънчев сплит", "Сърце", "Гърло", "Трето око", "Корона"];

export const crystalBySlug = (s: string) => CRYSTALS.find((c) => c.slug === s);
