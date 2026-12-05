import { Link, useRouterState } from "@tanstack/react-router";
import { TrophyIcon, UserRoundIcon, UsersRoundIcon } from "lucide-react";
import { useEffect } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import { Button } from "@/components/ui/button";

/** Shown for any URL that doesn't match a route. */
export const NotFound = () => {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    document.title = "Page not found · Enhanced Leaderboard – THE FINALS";

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, []);

  return (
    <PageWrapper
      title="Page not found"
      meta={
        <span className="[overflow-wrap:anywhere]">
          There's no page at {pathname}.
        </span>
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button variant="outline" size="sm" asChild>
          <Link to="/">
            <TrophyIcon />
            Leaderboards
          </Link>
        </Button>

        <Button variant="outline" size="sm" asChild>
          <Link to="/players">
            <UserRoundIcon />
            Find a player
          </Link>
        </Button>

        <Button variant="outline" size="sm" asChild>
          <Link to="/clubs">
            <UsersRoundIcon />
            Find a club
          </Link>
        </Button>
      </div>
    </PageWrapper>
  );
};
