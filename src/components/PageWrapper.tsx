import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Full-bleed red band that opens every page, like the game's section headers. */
export const ShowBand = ({
  children,
  className,
  bottom,
}: {
  children: ReactNode;
  className?: string;
  /** Rendered flush with the band's bottom edge, e.g. folder tabs. */
  bottom?: ReactNode;
}) => (
  <section className="tf-band relative isolate overflow-hidden bg-brand-red text-[#fff8f8]">
    <div className="tf-logo-pattern pointer-events-none absolute inset-0 -z-10" />

    <div className={cn("container max-sm:px-4", className)}>{children}</div>

    {bottom && <div className="container max-sm:px-4">{bottom}</div>}
  </section>
);

export const PageWrapper = ({
  children,
  title,
  meta,
  actions,
  fitTitleChars,
  bottom,
}: {
  children?: ReactNode;
  title: ReactNode;
  meta: ReactNode;
  actions?: ReactNode;
  /** Character count of a title that shouldn't break mid-word, like a player name. Shrinks it to fit narrow screens. */
  fitTitleChars?: number;
  /** Rendered flush with the band's bottom edge, e.g. folder tabs. */
  bottom?: ReactNode;
}) => (
  <>
    <ShowBand
      className={cn("pt-[25.5px]", bottom ? "pb-0" : "pb-10")}
      bottom={bottom}
    >
      <Link
        to="/"
        className="flex w-fit items-center gap-1.5 text-[15px] font-semibold uppercase text-white/80 transition-colors hover:text-white"
      >
        <ArrowLeftIcon size={16} /> Back to leaderboards
      </Link>

      <div className="mt-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="flex min-w-0 flex-col gap-4">
          <h1
            className="tf-headline wrap-break-word text-[clamp(2.5rem,5.5vw,4.75rem)]"
            style={
              fitTitleChars
                ? {
                    // Headline glyphs average about 0.64em wide, and the page has 1rem padding each side
                    fontSize: `max(1.75rem, min(clamp(2.5rem, 5.5vw, 4.75rem), calc((100vw - 2rem) / ${(fitTitleChars * 0.64).toFixed(2)})))`,
                  }
                : undefined
            }
          >
            {title}
          </h1>

          <div className="relative z-1 min-h-5 text-sm text-white/85">
            {meta}
          </div>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
        )}
      </div>
    </ShowBand>

    <div className="container flex flex-col gap-6 pt-8 max-sm:px-4">
      {children}
    </div>
  </>
);
