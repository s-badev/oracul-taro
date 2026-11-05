import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { SITE_NAME } from "@/lib/site";
import { Fleuron } from "./ornaments";

const NAV = [
  { to: "/taro", label: "Таро" },
  { to: "/kristali", label: "Кристали" },
  { to: "/razkladi", label: "Разклади" },
  { to: "/test", label: "Тест" },
  { to: "/chakri", label: "Чакри" },
  { to: "/dnevnik", label: "Дневник" },
  { to: "/misterii", label: "Мистерии" },
] as const;

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const d = localStorage.getItem("oracle-theme") === "dark";
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
  }, []);
  const set = (d: boolean) => {
    setDark(d);
    localStorage.setItem("oracle-theme", d ? "dark" : "light");
    document.documentElement.classList.toggle("dark", d);
  };
  return (
    <div className="font-ui flex items-center border border-border text-[0.66rem] uppercase tracking-[0.14em]" role="group" aria-label="Тема">
      <button onClick={() => set(false)} aria-pressed={!dark} className={`px-2.5 py-1.5 ${!dark ? "bg-secondary text-primary" : "text-muted-foreground"}`}>Пергамент</button>
      <button onClick={() => set(true)} aria-pressed={dark} className={`px-2.5 py-1.5 ${dark ? "bg-secondary text-primary" : "text-muted-foreground"}`}>Мастило</button>
    </div>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="border-b border-border">
      <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-10">
        <Link to="/" className="flex items-center" onClick={() => setOpen(false)}>
          <img src="/brand/logo-1-ink.svg" alt="Оракул" className="h-7 w-auto md:h-8 dark:hidden" />
          <img src="/brand/logo-1.svg" alt="Оракул" className="hidden h-7 w-auto dark:block md:h-8" />
        </Link>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Основна навигация">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="font-ui text-[0.78rem] tracking-[0.08em] text-muted-foreground transition-colors hover:text-primary" activeProps={{ className: "text-primary" }}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block"><ThemeToggle /></div>
          <button className="lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Меню" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border px-5 py-4 lg:hidden" aria-label="Мобилна навигация">
          <ul className="grid gap-3">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} onClick={() => setOpen(false)} className="font-display text-2xl text-foreground">{n.label}</Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 sm:hidden"><ThemeToggle /></div>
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
