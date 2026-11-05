export function Fleuron({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 2c.8 2.6 2.4 4 4.6 4.4-1.7 1-2.6 2.6-2.6 4.6 0 1.5.7 2.6 2 3.4-1.9.2-3.2-.6-4-2.2-.8 1.6-2.1 2.4-4 2.2 1.3-.8 2-1.9 2-3.4 0-2-.9-3.6-2.6-4.6C9.6 6 11.2 4.6 12 2Z" />
      <path d="M12 15.5c.4 2 1.6 3.4 3.5 4-.9.3-1.8.3-2.6 0 0 .9-.3 1.7-.9 2.5-.6-.8-.9-1.6-.9-2.5-.8.3-1.7.3-2.6 0 1.9-.6 3.1-2 3.5-4Z" />
    </svg>
  );
}

export function Rule({ children }: { children?: React.ReactNode }) {
  return (
    <div className="rule-ornament my-10" aria-hidden>
      {children ?? <Fleuron className="h-4 w-4" />}
    </div>
  );
}

export function SectionHead({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <header className="mb-8 text-center">
      {kicker && <p className="label-caps mb-3">{kicker}</p>}
      <h2 className="text-4xl text-foreground md:text-5xl">{title}</h2>
      {sub && <p className="mx-auto mt-3 max-w-xl italic text-muted-foreground">{sub}</p>}
    </header>
  );
}

export function PageHead({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <header className="fade-up mb-10 border-b border-border pb-8 text-center">
      {kicker && <p className="label-caps mb-4">{kicker}</p>}
      <h1 className="text-5xl text-foreground md:text-6xl">{title}</h1>
      {sub && <p className="mx-auto mt-4 max-w-2xl text-lg italic text-muted-foreground">{sub}</p>}
    </header>
  );
}
