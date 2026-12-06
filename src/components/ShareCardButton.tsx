import { CheckIcon, ImageIcon, Link2Icon, RotateCcwIcon } from "lucide-react";
import { ReactNode, useMemo, useState } from "react";
import { LeaderboardCombobox } from "@/components/LeaderboardCombobox";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  type LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";
import { byRecency } from "@/utils/playerApi";
import {
  allSeasons,
  cardFieldLabels,
  clubCardFields,
  clubCardFieldsWithData,
  defaultClubCardFields,
  defaultPlayerCardFields,
  parseCardFields,
  parseCardLeaderboard,
  pickCardLeaderboard,
  playerAllSeasonsFieldsWithData,
  playerCardFields,
  playerCardFieldsWithData,
  seasonsSummary,
  setCardSearchParams,
  type TCardBoard,
} from "@/utils/shareCard";

type TShareCardButtonProps = {
  kind: "player" | "club";
  /** Player name or club tag, as in the page URL */
  id: string;
  /** The player's or club's leaderboard rows. Without any, the button just copies the link */
  entries?: TCardEntry[];
};

type TCardEntry = { leaderboardId: string; updatedAt: string } & Record<
  string,
  unknown
>;

const webIdOf = (entry: TCardEntry) =>
  apiIdToWebId(entry.leaderboardId) as LeaderboardId;

const sectionLabelClass =
  "text-xs font-semibold uppercase tracking-wider text-muted-foreground";

type TButtonState = { icon: ReactNode; label: string };

/** Stacks every state in one cell so the button keeps the width of the widest */
const StableButtonContent = ({
  states,
  current,
  labelClassName,
}: {
  states: TButtonState[];
  current: string;
  labelClassName?: string;
}) => (
  <span className="grid">
    {states.map(({ icon, label }) => (
      <span
        key={label}
        className={cn(
          "col-start-1 row-start-1 flex items-center justify-center gap-2",
          label !== current && "invisible",
        )}
      >
        {icon}

        <span className={labelClassName}>{label}</span>
      </span>
    ))}
  </span>
);

const copyStates = (idle: TButtonState): TButtonState[] => [
  idle,
  { icon: <CheckIcon />, label: "Copied" },
  { icon: idle.icon, label: "Can't copy" },
];

/** The page's Share button, with options for the link preview card */
export const ShareCardButton = ({
  kind,
  id,
  entries,
}: TShareCardButtonProps) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<
    "link" | "image" | "link-failed" | "image-failed"
  >();
  const [card, setCard] = useState<TCardBoard>();
  const [fields, setFields] = useState<string[]>([]);
  const [loadedSrc, setLoadedSrc] = useState<string>();
  const [failedSrc, setFailedSrc] = useState<string>();

  const allowed: readonly string[] =
    kind === "player" ? playerCardFields : clubCardFields;
  const defaults: readonly string[] =
    kind === "player" ? defaultPlayerCardFields : defaultClubCardFields;

  // Same order and pick as the Worker, so the panel shows the board the card will use
  const sortedEntries = useMemo(
    () =>
      (entries ?? [])
        .filter((entry) => leaderboards[webIdOf(entry)]?.enabled)
        .sort(byRecency),
    [entries],
  );
  const availableIds = useMemo(
    () => new Set(sortedEntries.map(webIdOf)),
    [sortedEntries],
  );
  const summary = useMemo(
    () =>
      seasonsSummary(sortedEntries, kind === "player" ? "rank" : "clubRank"),
    [sortedEntries, kind],
  );

  const boardOf = (picked: TCardEntry | typeof allSeasons | undefined) =>
    picked === allSeasons ? allSeasons : picked && webIdOf(picked);

  // A `card` the player or club has no row for (an old link) falls back to the default card
  const defaultPicked = pickCardLeaderboard(sortedEntries, webIdOf);
  const picked =
    pickCardLeaderboard(sortedEntries, webIdOf, card) ?? defaultPicked;
  const selected = boardOf(picked);
  const defaultCard = boardOf(defaultPicked);

  // The board picker shows the default board while "All seasons" is selected
  const pickerEntry =
    sortedEntries.find((entry) => webIdOf(entry) === defaultLeaderboardId) ??
    sortedEntries[0];
  const pickerBoard =
    selected && selected !== allSeasons
      ? selected
      : pickerEntry && webIdOf(pickerEntry);

  // A board without the data (e.g. no league on sponsor boards) can't show that field
  const fieldsWithData: readonly string[] =
    kind === "club"
      ? selected
        ? clubCardFieldsWithData(selected, summary)
        : allowed
      : picked === allSeasons
        ? playerAllSeasonsFieldsWithData(summary, sortedEntries[0])
        : picked
          ? playerCardFieldsWithData(picked)
          : allowed;

  const fieldsAreDefault = allowed.every(
    (field) => fields.includes(field) === defaults.includes(field),
  );

  // Only all-seasons cards count seasons, so one board doesn't need the checkbox
  const visibleFields = allowed.filter(
    (field) => field !== "seasons" || selected === allSeasons,
  );

  // URLSearchParams escapes the commas in `show`, which works but reads badly in a shared link
  const cardQuery = (params: URLSearchParams) =>
    setCardSearchParams(params, {
      lb: selected,
      defaultLb: defaultCard,
      fields,
      allowed,
      defaults,
    })
      .toString()
      .replaceAll("%2C", ",");

  // The build id stops browsers showing a card the previous deploy drew, cached for an hour
  const imageQuery = cardQuery(new URLSearchParams({ build: __BUILD_ID__ }));
  const imageSrc = `/og/${kind}/${encodeURIComponent(id)}.png?${imageQuery}`;

  const flash = (state: typeof copied) => {
    setCopied(state);
    setTimeout(() => setCopied(undefined), 2000);
  };

  const copy = (text: string) =>
    navigator.clipboard.writeText(text).then(
      () => flash("link"),
      () => flash("link-failed"),
    );

  // Safari only allows the write if the ClipboardItem is made during the click, so it gets the blob as a promise
  const handleCopyImage = () =>
    navigator.clipboard
      .write([
        new ClipboardItem({
          "image/png": fetch(imageSrc).then((res) => res.blob()),
        }),
      ])
      .then(
        () => flash("image"),
        () => flash("image-failed"),
      );

  const handleOpenChange = (next: boolean) => {
    // Start from whatever card the current link already asks for
    if (next) {
      const params = new URLSearchParams(window.location.search);

      setCard(parseCardLeaderboard(params.get("card")));
      setFields(parseCardFields(params.get("show"), allowed, defaults));
    }

    setOpen(next);
  };

  const handleCopy = () => {
    const url = new URL(window.location.href);
    url.search = cardQuery(url.searchParams);

    copy(url.toString());
  };

  const linkLabel = (idle: string) =>
    copied === "link"
      ? "Copied"
      : copied === "link-failed"
        ? "Can't copy"
        : idle;

  const imageLabel =
    copied === "image"
      ? "Copied"
      : copied === "image-failed"
        ? "Can't copy"
        : "Copy image";

  const toggleField = (field: string, checked: boolean) =>
    setFields((current) =>
      checked
        ? [...current, field]
        : current.filter((value) => value !== field),
    );

  if (!selected) {
    return (
      <Button
        variant="band"
        aria-label="Share"
        size="sm"
        onClick={() => copy(window.location.href)}
      >
        <StableButtonContent
          states={copyStates({ icon: <Link2Icon />, label: "Share" })}
          current={linkLabel("Share")}
          labelClassName="max-sm:hidden"
        />
      </Button>
    );
  }

  const isLoading = loadedSrc !== imageSrc && failedSrc !== imageSrc;

  return (
    <ResponsivePopover
      title="Share"
      align="end"
      className="max-h-(--radix-popover-content-available-height) w-[440px] overflow-y-auto p-0 font-saira"
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        <Button variant="band" size="sm" aria-label="Share">
          <Link2Icon />

          <span className="max-sm:hidden">Share</span>
        </Button>
      }
    >
      <div className="flex flex-col gap-4 p-4 max-sm:overflow-y-auto">
        <div className="flex flex-col gap-2">
          <span className={sectionLabelClass}>Link preview</span>

          <div className="relative aspect-[1200/630] w-full overflow-hidden border bg-muted">
            {failedSrc === imageSrc ? (
              <span className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted-foreground">
                The preview isn't available here.
              </span>
            ) : (
              <img
                key={imageSrc}
                src={imageSrc}
                alt="Link preview card"
                onLoad={() => setLoadedSrc(imageSrc)}
                onError={() => setFailedSrc(imageSrc)}
                className="absolute inset-0 size-full"
              />
            )}

            {isLoading && (
              <span className="absolute inset-0 animate-pulse bg-muted" />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className={sectionLabelClass}>Leaderboard</span>

          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button
              variant="outline"
              aria-pressed={selected === allSeasons}
              onClick={() => setCard(allSeasons)}
              className={cn(
                "h-10 max-sm:h-11",
                selected === allSeasons
                  ? "border-foreground"
                  : "text-muted-foreground",
              )}
            >
              All seasons
            </Button>

            {pickerBoard && (
              <LeaderboardCombobox
                currentLeaderboard={leaderboards[pickerBoard]}
                onSelect={setCard}
                availableIds={availableIds}
                inactive={selected === allSeasons}
              />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className={sectionLabelClass}>Show on card</span>

            {/* Hidden rather than removed at the defaults, so the heading doesn't shift */}
            <button
              type="button"
              aria-label="Reset to defaults"
              title="Reset to defaults"
              onClick={() => setFields([...defaults])}
              className={cn(
                "-m-2 p-2 text-muted-foreground transition-colors mouse:hover:text-foreground",
                fieldsAreDefault && "invisible",
              )}
            >
              <RotateCcwIcon className="size-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {visibleFields.map((field) => {
              const hasData = fieldsWithData.includes(field);

              return (
                <label
                  key={field}
                  className={cn(
                    "flex items-center gap-2 py-1 text-sm max-sm:min-h-11 max-sm:text-base",
                    hasData
                      ? "cursor-pointer"
                      : "cursor-not-allowed text-muted-foreground opacity-60",
                  )}
                >
                  <Checkbox
                    checked={hasData && fields.includes(field)}
                    disabled={!hasData}
                    onCheckedChange={(checked) =>
                      toggleField(field, Boolean(checked))
                    }
                  />

                  {cardFieldLabels[field as keyof typeof cardFieldLabels]}
                </label>
              );
            })}
          </div>
        </div>

        <p className="-mb-2 text-xs text-muted-foreground">
          Post the page link in Discord, X, or other apps and they show this
          card.
        </p>

        <div className="flex gap-2 max-sm:flex-col">
          <Button onClick={handleCopy} className="flex-1 uppercase">
            <StableButtonContent
              states={copyStates({
                icon: <Link2Icon />,
                label: "Copy page link",
              })}
              current={linkLabel("Copy page link")}
            />
          </Button>

          <Button
            variant="outline"
            onClick={handleCopyImage}
            disabled={failedSrc === imageSrc}
            className="uppercase"
          >
            <StableButtonContent
              states={copyStates({ icon: <ImageIcon />, label: "Copy image" })}
              current={imageLabel}
            />
          </Button>
        </div>
      </div>
    </ResponsivePopover>
  );
};
