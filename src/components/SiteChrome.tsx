import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, RectangleVertical, Gem, GalleryHorizontalEnd, Compass, Flower2, NotebookPen, Sparkles, Orbit, Sun, Moon, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isInkTheme } from "@/lib/theme";
import { SITE_NAME } from "@/lib/site";
import { Fleuron } from "./ornaments";

const NAV = [
  { to: "/taro", label: "Таро", icon: RectangleVertical },
  { to: "/kristali", label: "Кристали", icon: Gem },
  { to: "/razkladi", label: "Разклади", icon: GalleryHorizontalEnd },
  { to: "/test", label: "Тест", icon: Compass },
  { to: "/chakri", label: "Чакри", icon: Flower2 },
  { to: "/dnevnik", label: "Моят алманах", icon: NotebookPen },
  { to: "/misterii", label: "Мистерии", icon: Sparkles },
  { to: "/astrologia", label: "Астрология", icon: Orbit },
] as const;

const READING = { to: "/gledane", label: "Гледай ми на Таро", icon: WandSparkles } as const;

function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const d = isInkTheme(localStorage.getItem("oracle-theme"));
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
  }, []);
  const set = (d: boolean) => {
    setDark(d);
    localStorage.setItem("oracle-theme", d ? "dark" : "light");
    document.documentElement.classList.toggle("dark", d);
  };
  return (
    <Button variant="plain" size="plain" onClick={() => set(!dark)} className="flex min-h-11 items-center gap-2 border border-border px-3 text-xs text-gold lg:min-h-9" aria-label={dark ? "Смени на Пергамент" : "Смени на Мастило"} title={dark ? "Смени на Пергамент" : "Смени на Мастило"}>
      {dark ? <Moon /> : <Sun />}<span>{dark ? "Мастило" : "Пергамент"}</span>
    </Button>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  return (
    <header className="site-header border-b border-border">
      <div className="site-width site-header-inner flex items-center justify-between gap-2 sm:gap-4">
        <Link to="/" className="flex items-center" onClick={() => setOpen(false)}>
          <img src="/brand/logo-1-ink.svg" alt="Оракул" className="h-7 w-auto md:h-8 dark:hidden" />
          <img src="/brand/logo-1.svg" alt="Оракул" className="hidden h-7 w-auto dark:block md:h-8" />
        </Link>
        <nav className="site-nav hidden items-center lg:flex" aria-label="Основна навигация">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="font-ui text-[0.78rem] tracking-[0.08em] text-muted-foreground transition-colors hover:text-primary" activeProps={{ className: "text-primary" }}>
              <n.icon aria-hidden="true" />{n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link to={READING.to} className="nav-reading font-ui hidden lg:inline-flex">
            <READING.icon aria-hidden="true" />
            {READING.label}
          </Link>
          <ThemeToggle />
          <Button variant="plain" size="icon" className="h-11 w-11 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Меню" aria-expanded={open} aria-controls="mobile-nav">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="mobile-nav border-t border-border px-5 py-4 lg:hidden" id="mobile-nav" aria-label="Мобилна навигация">
          <ul className="grid grid-cols-2 gap-3">
            <li className="col-span-2">
              <Link
                to={READING.to}
                onClick={() => setOpen(false)}
                className="nav-reading font-ui flex"
              >
                <READING.icon className="h-4 w-4" strokeWidth={1.4} />
                {READING.label}
              </Link>
            </li>
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-2 text-sm text-foreground"><n.icon className="h-4 w-4 text-gold" strokeWidth={1.4} />{n.label}</Link>
              </li>
            ))}
          </ul>

        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border px-5 py-10 text-center md:px-10">
      <div className="rule-ornament mb-6"><Fleuron className="h-4 w-4" /></div>
      <p className="font-display text-2xl text-foreground">{SITE_NAME}</p>
      <p className="mt-1 italic text-muted-foreground">Знаци за всеки ден.</p>
      <p className="mx-auto mt-6 max-w-xl text-sm text-muted-foreground">
        Съдържанието е с развлекателна цел и за самонаблюдение. То не е медицински, психологически или финансов съвет.
      </p>
      <p className="font-ui mt-3 text-xs text-muted-foreground">Илюстрации: Памела Колман Смит, 1909, обществено достояние.</p>
      <p className="font-ui mt-4 text-xs"><Link to="/zarezhdane" className="link-ink">Как да заредиш камък</Link></p>
    </footer>
  );
}
