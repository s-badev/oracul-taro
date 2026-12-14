import { useEffect, useState } from "react";

/** The page in plain words and as a link; neither ever carries birth data. */
export const ASTRO_ADDRESS = "oracul-taro.lovable.app/astrologia";
export const ASTRO_URL = `https://${ASTRO_ADDRESS}`;
export const CHROME_INTENT = `intent://${ASTRO_ADDRESS}#Intent;scheme=https;package=com.android.chrome;end`;

/** Browsers inside other apps, which can neither print nor save a file. */
export const isInAppBrowser = (userAgent: string) =>
  /Instagram|FBAN|FBAV|FB_IAB|Messenger|Line\/|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(
    userAgent,
  );

/** False on the server and in the first drawing, so that both draw the same page. */
export function useInAppBrowser() {
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isInAppBrowser(navigator.userAgent)), []);
  return inApp;
}
