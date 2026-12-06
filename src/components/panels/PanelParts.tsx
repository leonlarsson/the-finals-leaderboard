import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatTile = {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
};

// Columns per tile count, picked so no row is left with a lone tile
const tileColumns: Record<number, string> = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-3 lg:grid-cols-5",
  6: "sm:grid-cols-2 lg:grid-cols-3",
};

/** Row of big-number tiles that opens a stats panel. */
export const StatTiles = ({ tiles }: { tiles: StatTile[] }) => (
  <div
    className={cn(
      "grid gap-2",
      tileColumns[tiles.length] ?? "sm:grid-cols-2 lg:grid-cols-4",
    )}
  >
    {tiles.map((tile) => (
      <div key={tile.label} className="flex flex-col gap-2 border bg-card p-4">
        <span className="text-[11px] font-bold uppercase leading-none tracking-wide text-muted-foreground">
          {tile.label}
        </span>

        <span className="truncate pr-1 text-3xl font-[850] italic leading-none tracking-[-0.04em]">
          {tile.value}
        </span>

        {tile.sub && (
          <span className="truncate text-xs leading-none text-muted-foreground">
            {tile.sub}
          </span>
        )}
      </div>
    ))}
  </div>
);

/** Titled block inside a stats panel, with an optional control on the right. */
export const PanelSection = ({
  title,
  description,
  aside,
  bare,
  children,
}: {
  title: string;
  description?: ReactNode;
  aside?: ReactNode;
  /** Skip the card wrapper when the content brings its own. */
  bare?: boolean;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="flex flex-col gap-1.5">
        <h2 className="tf-title text-xl">{title}</h2>

        {description && (
          <p className="text-pretty text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      {aside}
    </div>

    {bare ? (
      children
    ) : (
      <div className="border bg-card p-4 sm:p-5">{children}</div>
    )}
  </section>
);

export const panelTableHeadClass =
  "border-b px-3 py-2.5 text-left text-[11px] max-[380px]:px-2 sm:px-4 font-bold uppercase tracking-wide text-muted-foreground";

export const panelTableCellClass =
  "border-b px-3 py-2.5 tabular-nums max-[380px]:px-2 sm:px-4";
