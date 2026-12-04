import type { Crystal } from "@/data/crystals";
import manifest from "@/data/crystal-images.json";

type Credit = { name: string; photo_title: string; author: string; license: string; license_url: string; page: string; width: number; height: number };
const CREDITS = manifest as Record<string, Credit>;
const POINTERS = import.meta.glob<{ url: string }>("../assets/crystals/*.webp.asset.json", { eager: true, import: "default" });

export function crystalPhoto(slug: string) {
  const p = POINTERS[`../assets/crystals/${slug}.webp.asset.json`];
  return p ? { url: p.url, credit: CREDITS[slug] } : null;
}

/** Shared photograph of a real specimen, centred and fully visible on a neutral stage. */
export function CrystalPhoto({ crystal, className = "", eager = false }: { crystal: Crystal; className?: string; eager?: boolean }) {
  const photo = crystalPhoto(crystal.slug);
  return (
    <div className={`crystal-stage ${className}`}>
      {photo && (
        <img
          src={photo.url}
          alt={`${crystal.name} — снимка на минерален образец`}
          width={photo.credit?.width}
          height={photo.credit?.height}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-contain"
        />
      )}
    </div>
  );
}

export function CrystalCredit({ crystal }: { crystal: Crystal }) {
  const c = crystalPhoto(crystal.slug)?.credit;
  if (!c) return null;
  return (
    <p className="font-ui mt-3 text-center text-[0.7rem] leading-snug text-muted-foreground">
      Снимка: {c.author} ·{" "}
      <a href={c.page} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">Wikimedia Commons</a> ·{" "}
      {c.license_url ? <a href={c.license_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">{c.license}</a> : c.license}
    </p>
  );
}
