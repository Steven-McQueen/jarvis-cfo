import { ExternalLink } from 'lucide-react';

/** A news item in the style of the app's news panels. Fictional sample copy, labelled as such. */
export function NewsCard() {
  return (
    <article className="px-4 py-4">
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-dim">
        <span className="font-semibold text-muted-foreground">Sample Wire</span>
        <span>2 hours ago</span>
        <span className="ml-auto flex gap-1.5">
          {['NVDA', 'AMD'].map((t) => <span key={t} className="rounded border border-border px-1.5 py-0.5 text-muted-foreground">{t}</span>)}
          <span className="rounded border border-border px-1.5 py-0.5 text-muted-foreground">Sentiment: mixed</span>
        </span>
      </div>
      <h4 className="font-page-heading mt-3 text-[19px] font-semibold leading-snug text-foreground">Data-centre buyers split orders between two accelerator vendors as supply loosens</h4>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
        Several large cloud customers are reported to be shifting a portion of next year's accelerator purchasing toward a second supplier, citing availability rather than price. Analysts say the larger vendor's lead in software remains the main barrier to a wider shift.
      </p>
      <div className="mt-3 flex items-center gap-3 text-[11px] text-dim">
        <span className="flex items-center gap-1"><ExternalLink className="h-3 w-3" />Read full article</span>
        <span>Illustrative headline, not a real report</span>
      </div>
    </article>
  );
}
