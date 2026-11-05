export const SITE_NAME = "Оракул";
export const SITE_TAGLINE = "Знаци за всеки ден.";
export const SITE_SUBLINE = "Карта и камък за самонаблюдение.";

export function pageTitle(t?: string) {
  return t ? `${t} · ${SITE_NAME}` : `${SITE_NAME} — ${SITE_TAGLINE}`;
}

export function meta(title: string, description: string) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ];
}
