import { useQuery } from "@tanstack/react-query";
import { MegaphoneIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SECOND } from "@/utils/time";
import { Linkify } from "./Linkify";

type NoticeData = { type: string | null; message: string | null };

const DISMISSED_KEY = "notice-dismissed";

export const Notice = () => {
  // Get initial data from localStorage to prevent flickering
  const initialData = () => {
    const data = localStorage.getItem("notice");

    if (!data) return null;

    try {
      return JSON.parse(data) as NoticeData;
    } catch {
      return { type: null, message: null };
    }
  };

  const [dismissed, setDismissed] = useState(() =>
    localStorage.getItem(DISMISSED_KEY),
  );

  const { data } = useQuery({
    queryKey: ["notice"],
    initialData: initialData(),
    queryFn: async () => {
      const res = await fetch(
        "https://api.the-finals-leaderboard.com/tfl/notice",
      );

      if (!res.ok) return null;

      const data = (await res.json()) as NoticeData;

      // Store in localStorage and return
      localStorage.setItem("notice", JSON.stringify(data));

      return data;
    },
    refetchInterval: SECOND * 30,
  });

  // A dismissal only hides the exact message that was dismissed
  if (!data?.message || dismissed === data.message) return null;

  const isWarning = data.type === "warning";

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, data.message!);
    setDismissed(data.message);
  };

  return (
    <div
      role={isWarning ? "alert" : "status"}
      className={cn("relative text-ink", isWarning ? "bg-pip" : "bg-[#fff8f8]")}
    >
      <div className="container flex items-start gap-3 py-3 max-sm:px-4 sm:items-center sm:gap-4">
        <span
          className={cn(
            "mt-px flex shrink-0 -skew-x-[14deg] items-center px-2 py-1 sm:mt-0",
            isWarning ? "bg-ink text-pip" : "bg-brand-red text-white",
          )}
        >
          <span className="flex skew-x-[14deg] items-center gap-1.5 text-xs font-[850] uppercase italic leading-none">
            {isWarning ? (
              <TriangleAlertIcon className="size-3.5" strokeWidth={2.5} />
            ) : (
              <MegaphoneIcon className="size-3.5" strokeWidth={2.5} />
            )}

            <span className="max-sm:sr-only">
              {isWarning ? "Heads up" : "Announcement"}
            </span>
          </span>
        </span>

        <p className="min-w-0 flex-1 whitespace-pre-line text-pretty text-sm font-medium leading-snug [&_a]:font-bold [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-2">
          <Linkify text={data.message} />
        </p>

        <button
          onClick={dismiss}
          title="Dismiss"
          aria-label="Dismiss notice"
          className="-my-1 -mr-1.5 ml-auto grid size-7 shrink-0 place-items-center text-ink/60 max-sm:-my-2.5 max-sm:-mr-3 max-sm:size-10 transition-colors hover:bg-ink/10 hover:text-ink"
        >
          <XIcon className="size-4" />
        </button>
      </div>

      {/* Caution tape along the bottom edge of warnings */}
      {isWarning && (
        <div className="h-1.5 bg-[repeating-linear-gradient(-45deg,#0c0a0e_0_8px,transparent_8px_16px)]" />
      )}
    </div>
  );
};
