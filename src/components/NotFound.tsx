import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { NoMatch } from "@/components/NoMatch";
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
    <PageWrapper title="Off the map" meta="There's no page at this address.">
      <div className="flex flex-col gap-4">
        <NoMatch
          eyebrow={pathname}
          title="Page not found"
          tips={[
            "Check the address for typos.",
            "The page may have moved. Try the links below.",
          ]}
        />

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/">Leaderboards</Link>
          </Button>

          <Button variant="outline" size="sm" asChild>
            <Link to="/players">Find a player</Link>
          </Button>

          <Button variant="outline" size="sm" asChild>
            <Link to="/clubs">Find a club</Link>
          </Button>
        </div>
      </div>
    </PageWrapper>
  );
};
