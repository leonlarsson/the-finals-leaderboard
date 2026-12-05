import { clubTileClass } from "./ClubSummaryCards";

const block = "animate-pulse bg-muted";

/** Placeholder for the summary tiles and the first tab while the club loads */
export const ClubPageSkeleton = () => (
  <div className="flex flex-col gap-10">
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={clubTileClass}>
          <div className={`h-3 w-20 ${block}`} />

          <div className={`h-7 w-16 ${block}`} />

          <div className={`h-3 w-28 max-w-full ${block}`} />
        </div>
      ))}
    </div>

    <div className="flex flex-col gap-3">
      <div className={`h-6 w-32 ${block}`} />

      <div className={`h-4 w-80 max-w-full ${block}`} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-[132px] border bg-card p-3 sm:p-4">
            <div className={`h-3 w-24 max-w-full ${block}`} />

            <div className={`mt-3 h-8 w-14 ${block}`} />

            <div className={`mt-3 h-3 w-20 max-w-full ${block}`} />
          </div>
        ))}
      </div>
    </div>
  </div>
);
