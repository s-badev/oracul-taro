import diwali from "@/assets/articles/diwali.jpg.asset.json";
import nestinarstvo from "@/assets/articles/nestinarstvo.jpg.asset.json";
import voynich from "@/assets/articles/voynich.jpg.asset.json";
import mary from "@/assets/articles/mary-celeste.jpg.asset.json";

export interface ArticleCoverData {
  kind: "image" | "typographic";
  image?: string;
  alt: string;
  credit: string;
  source?: string;
  license: string;
  licenseUrl?: string;
  caption: string;
  mark?: string;
}
export const ARTICLE_COVERS: Record<string, ArticleCoverData> = {
  "svetlinata-v-praznicite": { kind:"image", image:diwali.url, alt:"Празнични светлини по време на Дивали", credit:"Deepak Kumar", source:"https://commons.wikimedia.org/wiki/File:Diwali_Photograph.jpg", license:"CC BY-SA 4.0", licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/", caption:"Илюстративна снимка: светлини на Дивали. Изрязване за корица; намалена наситеност." },
  "nestinarstvoto-v-balgari": { kind:"image", image:nestinarstvo.url, alt:"Нестинари върху жарава в село Българи, 3 юни 2010 г.", credit:"Apokalipto", source:"https://commons.wikimedia.org/wiki/File:Nestinar.bulgari.jpg", license:"CC BY-SA 4.0", licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/", caption:"Нестинарство в Българи, 2010 г. Изрязване за корица; намалена наситеност." },
  "rakopisat-na-voynich": { kind:"image", image:voynich.url, alt:"Ботаническа страница с непознати знаци от ръкописа на Войнич", credit:"Неизвестен автор · Библиотека „Бейнеке“, Йейл", source:"https://commons.wikimedia.org/wiki/File:Voynich_Manuscript_(86).jpg", license:"Обществено достояние (PD-Art)", caption:"Страница от ръкописа на Войнич. Изрязване за корица; намалена наситеност." },
  "misteriyata-na-meri-selest": { kind:"image", image:mary.url, alt:"Картина на бъдещия „Мери Селест“ под първоначалното му име „Амазон“, 1861 г.", credit:"Авторът не е установен; възможно е Оноре Пелегрен", source:"https://commons.wikimedia.org/wiki/File:Mary_Celeste_as_Amazon_in_1861.jpg", license:"Обществено достояние", caption:"Корабът като „Амазон“, 1861 г.; не е изображение на откриването му през 1872 г. Изрязване; намалена наситеност." },
  "tungusskiyat-fenomen": { kind:"typographic", alt:"Типографска корица за Тунгуския феномен", credit:"Оракул · оригинален типографски дизайн", license:"Оригинален дизайн", caption:"Типографска корица", mark:"1908" },
  "pentagramata-prez-vekovete": { kind:"typographic", alt:"Типографска корица за пентаграмата през вековете", credit:"Оракул · оригинален типографски дизайн", license:"Оригинален дизайн", caption:"Типографска корица", mark:"V" },
  "ramazan-i-ramazan-bayram": { kind:"typographic", alt:"Типографска корица за Рамазан и празника след поста", credit:"Оракул · оригинален типографски дизайн", license:"Оригинален дизайн", caption:"Типографска корица", mark:"IX" },
  "anhat-znak-za-zhivot": { kind:"typographic", alt:"Типографска корица за анха, знака за живот", credit:"Оракул · оригинален типографски дизайн", license:"Оригинален дизайн", caption:"Типографска корица", mark:"☥" },
  "labirintat-v-shartar": { kind:"typographic", alt:"Типографска корица за лабиринта в Шартър", credit:"Оракул · оригинален типографски дизайн", license:"Оригинален дизайн", caption:"Типографска корица", mark:"XIII" },
};
