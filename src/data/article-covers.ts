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
  "svetlinata-v-praznicite": {"kind": "image", "image": "/articles/svetlinata-v-praznicite.webp", "alt": "Запалени глинени лампи на празника Дивали", "credit": "Khokarahman", "source": "https://commons.wikimedia.org/wiki/File:Diwali_Festival.jpg", "license": "CC BY-SA 4.0", "caption": "Лампи на Дивали. Изрязване и умерено намалена наситеност.", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"},
  "nestinarstvoto-v-balgari": { kind:"image", image:nestinarstvo.url, alt:"Нестинари върху жарава в село Българи, 3 юни 2010 г.", credit:"Apokalipto", source:"https://commons.wikimedia.org/wiki/File:Nestinar.bulgari.jpg", license:"CC BY-SA 4.0", licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/", caption:"Нестинарство в Българи, 2010 г. Изрязване за корица; намалена наситеност." },
  "rakopisat-na-voynich": { kind:"image", image:voynich.url, alt:"Ботаническа страница с непознати знаци от ръкописа на Войнич", credit:"Неизвестен автор · Библиотека „Бейнеке“, Йейл", source:"https://commons.wikimedia.org/wiki/File:Voynich_Manuscript_(86).jpg", license:"Обществено достояние (PD-Art)", caption:"Страница от ръкописа на Войнич. Изрязване за корица; намалена наситеност." },
  "misteriyata-na-meri-selest": { kind:"image", image:mary.url, alt:"Картина на бъдещия „Мери Селест“ под първоначалното му име „Амазон“, 1861 г.", credit:"Авторът не е установен; възможно е Оноре Пелегрен", source:"https://commons.wikimedia.org/wiki/File:Mary_Celeste_as_Amazon_in_1861.jpg", license:"Обществено достояние", caption:"Корабът като „Амазон“, 1861 г.; не е изображение на откриването му през 1872 г. Изрязване; намалена наситеност." },
  "tungusskiyat-fenomen": {"kind": "image", "image": "/articles/tungusskiyat-fenomen.webp", "alt": "Повалени дървета край река Подкаменна Тунгуска, заснети през 1929 г.", "credit": "Експедиция на Леонид Кулик", "source": "https://commons.wikimedia.org/wiki/File:Tunguska_Ereignis-1.jpg", "license": "Обществено достояние", "caption": "Архивен кадър от експедицията на Леонид Кулик през 1929 г. Изрязване и топла монохромна обработка."},
  "pentagramata-prez-vekovete": {"kind": "image", "image": "/articles/pentagramata-prez-vekovete.webp", "alt": "Историческа гравюра на човешка фигура, вписана в пентаграма", "credit": "Хайнрих Корнелий Агрипа", "source": "https://commons.wikimedia.org/wiki/File:Pentagram_and_human_body_(Agrippa).jpg", "license": "Обществено достояние", "caption": "Гравюра от „De occulta philosophia“ на Хайнрих Корнелий Агрипа. Цветова обработка и оформление за корица."},
  "ramazan-i-ramazan-bayram": {"kind": "image", "image": "/articles/ramazan-i-ramazan-bayram.webp", "alt": "Запален рамазански фенер с топли отблясъци по стената", "credit": "Pshahma", "source": "https://commons.wikimedia.org/wiki/File:Ramadan_lantern.jpg", "license": "CC BY-SA 4.0", "caption": "Рамазански фенер. Изрязване и умерена тонална обработка.", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"},
  "anhat-znak-za-zhivot": {"kind": "image", "image": "/articles/anhat-znak-za-zhivot.webp", "alt": "Син фаянсов церемониален предмет във формата на анх", "credit": "The Metropolitan Museum of Art · Open Access", "source": "https://commons.wikimedia.org/wiki/File:Ceremonial_Implement_in_the_Shape_of_an_Ankh_MET_LC-30_8_30_EGDP025680.jpg", "license": "CC0", "caption": "Анх от гробницата на Тутмос IV, The Met, № 30.8.30. Изрязване и разширяване на фона.", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en"},
  "labirintat-v-shartar": {"kind": "image", "image": "/articles/labirintat-v-shartar.webp", "alt": "Каменните извивки на лабиринта в пода на катедралата в Шартър", "credit": "Daderot", "source": "https://commons.wikimedia.org/wiki/File:Labyrinth_at_Chartres_Cathedral.JPG", "license": "CC BY-SA 3.0", "caption": "Лабиринтът в катедралата в Шартър. Изрязване и умерено намалена наситеност.", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"},
};
