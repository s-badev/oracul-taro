import type { Article } from "@/data/articles";
export function ArticleCover({ article, large = false }: { article: Article; large?: boolean }) {
  const cover = article.cover;
  if (!cover) return null;
  return <div className={`article-cover ${large ? "article-cover-large" : ""}`} data-cover={article.slug}>
    {cover.image ? <img src={cover.image} alt={cover.alt} loading={large ? "eager" : "lazy"} /> : <div className="typographic-cover" role="img" aria-label={cover.alt}><p className="label-caps">{article.category}</p><span className="cover-mark" aria-hidden="true">{cover.mark}</span><p className="cover-title">{article.title}</p></div>}
  </div>;
}
export function ArticleCoverCredit({ article }: { article: Article }) {
  const cover = article.cover;
  if (!cover) return null;
  return <div className="mt-3 text-xs leading-relaxed text-muted-foreground"><p>{cover.caption}</p><p className="mt-1">{cover.credit}{cover.source && <> · <a className="underline underline-offset-2" href={cover.source} target="_blank" rel="noopener noreferrer">Източник</a></>} · {cover.licenseUrl ? <a className="underline underline-offset-2" href={cover.licenseUrl} target="_blank" rel="noopener noreferrer">{cover.license}</a> : cover.license}</p></div>;
}
