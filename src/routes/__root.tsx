import {
  createRootRoute,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";
import { CommandPalette } from "@/components/CommandPalette";
import CommunityProgress from "@/components/CommunityProgress";
import { GitHubIcon, XTwitterIcon } from "@/components/icons";
import { KeyboardShortcutsDialog } from "@/components/KeyboardShortcutsDialog";
import { NotFound } from "@/components/NotFound";
import { Notice } from "@/components/Notice";
import { ThemeProvider } from "@/components/ThemeProvider";
import ThemeToggle from "@/components/ThemeToggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { communityEvents } from "@/utils/communityEvents";
import { modKeyLabel } from "@/utils/platform";

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFound,
});

const navLinkClass =
  "relative flex shrink-0 items-center px-2.5 text-sm font-medium uppercase sm:px-3 sm:text-[15px] text-white/60 transition-colors hover:text-white";
const navLinkActiveClass =
  "text-white after:absolute after:inset-x-2.5 after:bottom-0 sm:after:inset-x-3 after:h-[3px] after:bg-white";

const NavItems = () => (
  <>
    <Link
      to="/"
      className={navLinkClass}
      activeOptions={{ exact: true, includeSearch: false }}
      activeProps={{ className: navLinkActiveClass }}
    >
      Leaderboards
    </Link>

    <Link
      to="/players"
      className={navLinkClass}
      activeProps={{ className: navLinkActiveClass }}
    >
      Players
    </Link>

    <Link
      to="/clubs"
      className={navLinkClass}
      activeProps={{ className: navLinkActiveClass }}
    >
      Clubs
    </Link>

    <Link
      to="/compare"
      className={navLinkClass}
      activeProps={{ className: navLinkActiveClass }}
    >
      Compare
    </Link>

    <Link
      to="/favorites"
      className={navLinkClass}
      activeProps={{ className: navLinkActiveClass }}
    >
      Favorites
    </Link>
  </>
);

/** Scrollable nav row for small screens. Edges fade only while there's more to scroll to. */
const MobileNav = () => {
  const ref = useRef<HTMLElement>(null);
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const [fade, setFade] = useState({ start: false, end: false });

  const updateFade = () => {
    const el = ref.current;
    if (!el) return;

    setFade({
      start: el.scrollLeft > 4,
      end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.querySelector<HTMLElement>("[data-status=active]")?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
    updateFade();

    window.addEventListener("resize", updateFade);

    return () => window.removeEventListener("resize", updateFade);
  }, [pathname]);

  return (
    <nav
      ref={ref}
      onScroll={updateFade}
      className={cn(
        "flex h-11 items-stretch justify-between overflow-x-auto border-t border-white/10 px-1.5 [scrollbar-width:none] sm:justify-start sm:px-5 lg:hidden [&::-webkit-scrollbar]:hidden",
        fade.start && fade.end
          ? "[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
          : fade.end
            ? "[mask-image:linear-gradient(to_right,black_88%,transparent)]"
            : fade.start &&
              "[mask-image:linear-gradient(to_right,transparent,black_12%)]",
      )}
    >
      <NavItems />
    </nav>
  );
};

// A skewed red plate, like the stickers on the show's set
const Wordmark = ({ size = "md" }: { size?: "md" | "lg" }) => (
  <>
    {/* On phones the plate becomes a strip of tape slapped across the name */}
    {size === "md" && (
      <span className="flex flex-col items-start sm:hidden">
        <span className="tf-headline text-[27px] leading-none text-white">
          The Finals
        </span>

        <span className="-mt-1 ml-6 -rotate-[4deg] bg-brand-red px-1.5 pb-[3px] pt-1 text-[10px] font-[850] uppercase italic leading-none tracking-[0.2em] text-white shadow-[2px_2px_0_rgb(0_0_0/0.55)]">
          Leaderboard
        </span>
      </span>
    )}

    <WordmarkPlate size={size} />
  </>
);

const WordmarkPlate = ({ size }: { size: "md" | "lg" }) => (
  <span
    className={cn(
      "group/wm items-center gap-2",
      size === "md" ? "hidden sm:flex" : "flex",
    )}
  >
    <span
      className={cn(
        "tf-headline leading-none text-white",
        size === "lg" ? "text-[38px]" : "text-[30px]",
      )}
    >
      The Finals
    </span>

    <span className="-skew-x-[14deg] bg-brand-red px-2 pb-[3px] pt-[5px] transition-[transform,background-color] duration-200 group-hover/wm:-translate-y-0.5 group-hover/wm:bg-white">
      <span
        className={cn(
          "block skew-x-[14deg] font-saira font-[850] uppercase italic leading-none tracking-[-0.02em] text-white transition-colors group-hover/wm:text-brand-red",
          size === "lg" ? "text-[22px]" : "text-[17px]",
        )}
      >
        Leaderboard
      </span>
    </span>
  </span>
);

const FooterLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <a
    href={href}
    target="_blank"
    className="text-white underline decoration-white/30 underline-offset-[3px] transition-colors hover:decoration-brand-red"
  >
    {children}
  </a>
);

function RootComponent() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shareLabel, setShareLabel] = useState("Share this site");

  const share = () => {
    const shareData = {
      title: document.title,
      text: "Check out the Enhanced Leaderboard for THE FINALS!",
      url: "https://the-finals-leaderboard.com",
    };

    if (
      typeof navigator.canShare === "function" &&
      navigator.canShare(shareData)
    ) {
      navigator.share(shareData);
      return;
    }

    navigator.clipboard.writeText(shareData.url).then(() => {
      setShareLabel("Link copied");
      setTimeout(() => setShareLabel("Share this site"), 1500);
    });
  };

  return (
    <ThemeProvider defaultTheme="dark" storageKey="ui-theme">
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

      <KeyboardShortcutsDialog />

      <div className="flex min-h-screen flex-col">
        <header className="bg-ink text-white">
          <div className="container flex h-16 items-stretch gap-8 max-sm:px-4">
            <Link
              to="/"
              className="flex shrink-0 items-center"
              aria-label="THE FINALS Leaderboard home"
            >
              <Wordmark />
            </Link>

            <nav className="hidden items-stretch lg:flex">
              <NavItems />
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setPaletteOpen(true)}
                aria-label="Find a player or club"
                className="flex h-9 select-none items-center justify-center gap-2 whitespace-nowrap text-sm text-white/55 transition-colors hover:text-white max-xl:w-9 max-xl:hover:bg-white/10 xl:border xl:border-white/20 xl:pl-3 xl:pr-1.5 xl:text-white/60 xl:hover:border-white/50"
              >
                <SearchIcon className="size-[18px] xl:size-3.5" />

                <span className="hidden pr-6 xl:inline">
                  Find a player or club
                </span>

                <kbd className="hidden bg-white/10 px-1.5 py-0.5 text-[11px] font-medium text-white/70 xl:inline">
                  {modKeyLabel()} K
                </kbd>
              </button>

              <ThemeToggle />
            </div>
          </div>

          <MobileNav />
        </header>

        <Notice />

        <CommunityProgress
          eventData={Object.values(communityEvents).find((x) => x.active)}
        />

        <main className="flex-1 pb-20">
          <Outlet />
        </main>

        <footer className="bg-ink text-white/60">
          <div className="container flex flex-col gap-6 py-10 text-sm max-sm:px-4 md:flex-row md:items-end md:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <Wordmark size="lg" />

              <p>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipContent className="max-w-xs">
                      The developer currently works at Embark&nbsp;Studios, but
                      this website and the API are fully independent.
                    </TooltipContent>

                    <TooltipTrigger asChild>
                      <span className="cursor-default">
                        Not affiliated with{" "}
                        <FooterLink href="https://www.embark-studios.com/">
                          Embark&nbsp;Studios
                        </FooterLink>
                      </span>
                    </TooltipTrigger>
                  </Tooltip>
                </TooltipProvider>
                . All imagery and data is owned by Embark&nbsp;Studios. Built by{" "}
                <FooterLink href="https://x.com/mozzyfx">Mozzy</FooterLink> on
                top of the open{" "}
                <FooterLink href="https://github.com/leonlarsson/the-finals-api">
                  leaderboard API
                </FooterLink>
                .
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={share}
                className="mr-3 whitespace-nowrap text-sm font-semibold uppercase text-white transition-colors hover:text-brand-red"
              >
                {shareLabel}
              </button>

              <a
                href="https://x.com/mozzyfx"
                target="_blank"
                title="Mozzy on X"
                className="grid size-9 place-items-center text-white transition-colors hover:bg-white/10"
              >
                <XTwitterIcon className="size-[18px]" />
              </a>

              <a
                href="https://github.com/leonlarsson/the-finals-leaderboard"
                target="_blank"
                title="Source on GitHub"
                className="grid size-9 place-items-center text-white transition-colors hover:bg-white/10"
              >
                <GitHubIcon className="size-5" />
              </a>
            </div>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  );
}
