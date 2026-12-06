import { useSyncExternalStore } from "react";

/** Live result of a CSS media query. */
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);

      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );

/** True below Tailwind's `sm` breakpoint. */
export const useIsMobile = () => useMediaQuery("(max-width: 639px)");

/** True from Tailwind's `md` breakpoint, where the tables replace the phone lists. */
export const useIsTableLayout = () => useMediaQuery("(min-width: 48rem)");
