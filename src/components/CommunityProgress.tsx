import { skipToken, useQuery } from "@tanstack/react-query";
import { CommunityEvent } from "@/utils/communityEvents";

type Props = {
  eventData?: CommunityEvent;
};

const CommunityProgress = ({ eventData }: Props) => {
  const { data, isError } = useQuery({
    queryKey: ["community-event", eventData?.name],
    queryFn: eventData
      ? async () => {
          const data = await eventData.fetchData();

          return {
            goal: data.progress.goal,
            current: Math.min(data.progress.current, eventData.initialGoal),
          };
        }
      : skipToken,
    refetchInterval: 60_000,
    initialData: { goal: eventData?.initialGoal ?? 0, current: 0 },
  });

  if (!eventData || !data || isError) return null;

  return (
    <div className="border-t border-white/10 bg-ink text-white">
      <div className="container flex flex-col gap-2 py-3 text-sm tabular-nums max-sm:px-4">
        <span className="flex items-center gap-2">
          <span className="bg-pip px-1.5 py-0.5 text-xs font-bold uppercase text-ink">
            Community event
          </span>

          <span className="tf-title text-base">{eventData.name}</span>
        </span>

        <span className="flex flex-wrap justify-between text-white/65">
          {eventData.type === "cash" && (
            <>
              <span>
                {new Intl.NumberFormat("en", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(data.current)}{" "}
                •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>
                {new Intl.NumberFormat("en", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(data.goal)}
              </span>
            </>
          )}

          {eventData.type === "distance" && (
            <>
              <span>
                {new Intl.NumberFormat("en", {
                  style: "decimal",
                  maximumFractionDigits: 0,
                }).format(data.current)}{" "}
                km •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>
                {new Intl.NumberFormat("en", {
                  style: "decimal",
                  maximumFractionDigits: 0,
                }).format(data.goal)}{" "}
                km
              </span>
            </>
          )}

          {eventData.type === "eliminations" && (
            <>
              <span>
                {data.current.toLocaleString("en")} eliminations •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>{data.goal.toLocaleString("en")} eliminations</span>
            </>
          )}

          {eventData.type === "damage" && (
            <>
              <span>
                {data.current.toLocaleString("en")} damage •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>{data.goal.toLocaleString("en")} damage</span>
            </>
          )}

          {eventData.type === "roundsPlayed" && (
            <>
              <span>
                {data.current.toLocaleString("en")} rounds played •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>{data.goal.toLocaleString("en")} rounds played</span>
            </>
          )}

          {eventData.type === "grenadeDetonations" && (
            <>
              <span>
                {data.current.toLocaleString("en")} grenades detonated •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>{data.goal.toLocaleString("en")} grenades detonated</span>
            </>
          )}

          {eventData.type === "cashoutsStolen" && (
            <>
              <span>
                {data.current.toLocaleString("en")} cashouts stolen •{" "}
                {new Intl.NumberFormat("en", {
                  style: "percent",
                  maximumFractionDigits: 1,
                }).format(data.current / data.goal)}
              </span>

              <span>{data.goal.toLocaleString("en")} cashouts stolen</span>
            </>
          )}
        </span>

        <div className="h-1.5 overflow-hidden bg-white/15">
          <div
            className="h-full bg-brand-red transition-all duration-500"
            style={{ width: `${(data.current / data.goal) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default CommunityProgress;
