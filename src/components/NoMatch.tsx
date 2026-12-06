import type { ReactNode } from "react";

/** Empty result panel: ink headline slab on the left, numbered tips on the right. */
export const NoMatch = ({
  eyebrow,
  title,
  tips,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  tips: ReactNode[];
}) => (
  <div className="grid border bg-card md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
    <div className="flex min-w-0 flex-col justify-center gap-3 bg-ink p-6 text-white md:p-8">
      <span className="truncate text-xs font-bold uppercase tracking-wide text-pip">
        {eyebrow}
      </span>

      <p className="tf-headline text-balance wrap-break-word text-4xl md:text-5xl">
        {title}
      </p>
    </div>

    <ol className="flex flex-col justify-center divide-y">
      {tips.map((tip, i) => (
        <li
          key={i}
          className="flex items-baseline gap-4 px-5 py-3.5 text-sm md:px-6"
        >
          <span className="w-6 shrink-0 text-lg font-[850] italic leading-none text-brand-red">
            {String(i + 1).padStart(2, "0")}
          </span>

          <span className="text-muted-foreground">{tip}</span>
        </li>
      ))}
    </ol>
  </div>
);
