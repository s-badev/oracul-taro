# 🔮 Оракул — Таро, кристали и личен алманах

[![Отвори Оракул](https://img.shields.io/badge/Live%20Demo-Oracul-715638?style=for-the-badge)](https://oracul-taro.lovable.app/)

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TanStack Start](https://img.shields.io/badge/TanStack-Start-FF4154)](https://tanstack.com/start)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

> **Знаци за всеки ден.** Обърни дневната карта, разгледай кристала за деня или направи разклад. Разкритите дневни карти, завършените разклади и любимите карти и кристали се събират в „Моят алманах“.

„Оракул“ е интерактивен алманах на български за самонаблюдение. Той съчетава ежедневен ритуал, каталог на 22-та Старши аркана, интерактивни разклади и редакционни материали за символи, вярвания и мистерии.

**English summary.** Oracul is a Bulgarian-language tarot and crystal almanac for reflection. It includes daily picks, interactive spreads, reference pages and a personal archive stored in the browser.

---

## 🖼️ Екрани

| Начална страница · Мастило | Разклад с три карти · Пергамент |
| --- | --- |
| ![Начална страница с интерактивна колода и карта на деня](docs/screenshots/home-desktop.webp) | ![Завършен разклад с три карти и шаблон „Решение“](docs/screenshots/spread-desktop.webp) |

### Мобилни изгледи

![Мобилни изгледи на картата на деня, Таро каталога и личния алманах](docs/screenshots/mobile-gallery.webp)

---

## ✨ Основни функции

- **Дневен ритуал.** Картата, кристалът и утвърждението се определят от местната календарна дата. Интерактивната колода и дневното тълкуване показват една и съща карта.
- **Таро каталог.** Профили на 22-та Старши аркана с изправено и обърнато тълкуване, въпрос за размисъл и интерактивни означения на символи при част от картите.
- **Разклади.** Една карта, три карти или Келтски кръст с десет позиции. Разкладът с три карти има шаблони за решение, отношения и работа.
- **Моят алманах.** Завършеният разклад се записва автоматично. Дневната карта се записва при първото ѝ обръщане за датата. Историята има списък и календар за дневните карти, преглед на разклади, филтри за любими и JSON експорт.
- **Кристали и чакри.** Каталог с профили на кристали, тест за избор на камък и интерактивна карта на седемте чакри.
- **Мистерии и религии.** Статии за традиции, символи и необяснени истории, с източници в публикациите, където са посочени.
- **Астрология.** Натална карта по дата, час и място на раждане: знаци, домове, аспекти, дневен транзит на Луната и картинка за споделяне. Изчисленията стават в браузъра и рождените данни не се изпращат никъде.
- **Мастило и Пергамент.** Две теми със запазване на избора при презареждане.

### 🧭 Как се попълва алманахът

```mermaid
flowchart TD
  A["Отвори Оракул"] --> B["Обърни картата на деня"]
  A --> C["Избери разклад"]
  C --> D["Разкрий всички карти"]
  B --> E["Запис за местната дата"]
  D --> F["Запис с карти и позиции"]
  E --> G["Моят алманах"]
  F --> G
  G --> H["Прегледай историята"]
  G --> I["Изтегли JSON архив"]
```

---

## 🌐 Страници

| Страница | Адрес | Какво съдържа |
| --- | --- | --- |
| Днес в алманаха | [`/`](https://oracul-taro.lovable.app/) | Колода, карта, кристал и утвърждение на деня |
| Таро | [`/taro`](https://oracul-taro.lovable.app/taro) | Каталог и профили на `/taro/:slug` |
| Кристали | [`/kristali`](https://oracul-taro.lovable.app/kristali) | Каталог и профили на `/kristali/:slug` |
| Разклади | [`/razkladi`](https://oracul-taro.lovable.app/razkladi) | Избор на подредба, теглене и разкриване |
| Тест | [`/test`](https://oracul-taro.lovable.app/test) | Въпросник с предложение за кристал |
| Чакри | [`/chakri`](https://oracul-taro.lovable.app/chakri) | Фигура със седем избираеми точки |
| Моят алманах | [`/dnevnik`](https://oracul-taro.lovable.app/dnevnik) | Разклади, дневни карти и любими |
| Мистерии | [`/misterii`](https://oracul-taro.lovable.app/misterii) | Четива и статии на `/misterii/:slug` |
| Астрология | [`/astrologia`](https://oracul-taro.lovable.app/astrologia) | Натална карта; градове и села от [GeoNames](https://www.geonames.org/), CC BY 4.0; символи от DejaVu Sans ([лиценз](public/licenses/dejavu-fonts.txt)); небе, Луна, планети и стихии за всяка карта, звезди от [d3-celestial](https://github.com/ofrohn/d3-celestial), BSD-3-Clause ([лиценз](public/licenses/d3-celestial.txt)); целият хороскоп като PDF през печата на браузъра |
| Как да заредиш камък | [`/zarezhdane`](https://oracul-taro.lovable.app/zarezhdane) | Стъпки за личен ритуал |

---

## 🏗️ Архитектура

| Път | Отговорност |
| --- | --- |
| [`src/routes/`](src/routes) | Страници и динамични маршрути в TanStack Start |
| [`src/data/`](src/data) | Карти, кристали, статии, символи и шаблони за разклади |
| [`src/components/`](src/components) | Интерактивна колода, карти, календар и алманах |
| [`src/lib/daily.ts`](src/lib/daily.ts) | Дневен избор според местната дата, изчислен в браузъра |
| [`src/lib/journal.ts`](src/lib/journal.ts) | Съхранение на разклади, дневни карти и любими в `localStorage` |
| [`src/lib/theme.ts`](src/lib/theme.ts) и [`src/styles.css`](src/styles.css) | Теми, дизайн и адаптивно оформление |

Приложението рендерира страниците чрез TanStack Start. Алманахът и настройките се пазят в текущия браузър, без акаунт или база данни. Изчистването на данните на сайта изтрива локалния алманах.

Илюстрациите на картите са от колодата „Райдър–Уейт–Смит“, с рисунки на Памела Колман Смит, и се зареждат от Wikimedia Commons. Част от останалите изображения са файлове, хоствани в Lovable и описани с `.asset.json` указатели. Пълното им визуализиране зависи от достъпа до тези източници.

## 🧰 Технологии

| Слой | Технологии |
| --- | --- |
| Интерфейс и маршрути | React 19, TanStack Start, TanStack Router |
| Език и билд | TypeScript 5, Vite 8 |
| Стилове и компоненти | Tailwind CSS 4, Radix UI, Lucide |
| Сървърен билд | Nitro чрез Lovable Vite конфигурацията |
| Тестове | Vitest, Testing Library |

---

## 💻 Локално стартиране

Използвай Node.js 24 LTS и Bun за инсталиране по заключените версии.

```bash
git clone https://github.com/s-badev/oracul-taro.git
cd oracul-taro
bun install --frozen-lockfile
npm run dev
```

Отвори адреса, който Vite показва в терминала.

```bash
npm run test
npm run build
```

Проектът е свързан с [редактора на Lovable](https://lovable.dev/projects/60bb647b-1eca-4451-b029-1badbe86801d). Правилата за добавяне на страници са описани в [документацията за маршрутите](src/routes/README.md).

## 🧪 Бърза проверка

1. Отвори началната страница и обърни картата на деня.
2. В „Разклади“ избери три карти и шаблон „Решение“. Изтегли и разкрий всички карти.
3. Отвори „Моят алманах“. Провери разклада и дневната карта, превключи на календар и изтегли JSON архив.
4. Смени темата на „Пергамент“ и презареди. Провери дали изборът е запазен.

---

**Автор** · [Стефан Бадев](https://github.com/s-badev)
