export const SearchSkeletons = ({ hideTop }: { hideTop?: boolean }) => (
  <div className="flex flex-col gap-3">
    {!hideTop && <div className="h-4 w-32 animate-pulse bg-muted" />}

    {Array.from({ length: 5 }).map((_, i) => (
      <div key={i} className="animate-pulse border bg-card">
        <div className="flex h-20 items-stretch border-b">
          <div className="w-[4.5rem] shrink-0 border-r bg-muted/40 sm:w-24" />

          <div className="flex flex-1 flex-col justify-center gap-2 px-3 sm:px-4">
            <div className="h-5 w-44 max-w-full bg-muted" />

            <div className="h-3 w-56 max-w-full bg-muted" />
          </div>
        </div>

        <div className="flex flex-col gap-2 p-3 sm:p-4">
          {Array.from({ length: 2 }).map((_, j) => (
            <div key={j} className="flex gap-1.5">
              <div className="hidden h-3 w-[6.5rem] shrink-0 bg-muted sm:block" />

              {Array.from({ length: 3 }).map((_, k) => (
                <div key={k} className="h-5 w-24 bg-muted" />
              ))}
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);
