# Enhanced THE FINALS Leaderboard

This is a leaderboard for THE FINALS, a game from Embark Studios. This project aims to provide a better leaderboard than the one provided by Embark Studios, with additional features such as searching, filtering, sorting, more leaderboards, all while being faster.

To run locally:

```bash
pnpm install
pnpm dev
```

### Adding a new leaderboard

1. Add new leaderboards to `src/utils/leaderboards.tsx`. Usually just means copy pasting, updating `leaderboard.group`, `defaultSeason`, `defaultLeaderboardId`, `leaderboardIdsToPrefetch`, `apiIdToWebId`, `getSeasonGroup`, and `seasonOrder`
2. If the leaderboard uses the `"leagueFilter"` feature, add it to `src/utils/leagues.ts`
3. Add new leaderboards to `src/utils/leagues.ts`
4. **(Sponsor leaderboards only)** Add the sponsor list to `leaderboardToSponsors` in `src/components/panels/LeaderboardStatsPanel.tsx`. Add new sponsors to `allSponsors` in the same file if they're new
5. **(New sponsors only)** Add the sponsor to `src/components/SponsorImage.tsx` (`sponsors` array + `styles` object). Add the sponsor PNGs (`sponsor-<name>.png` and `sponsor-<name>-icon.png`) to `public/images/sponsors/`, then run `pnpm run images`
6. **(New league images only)** Add the PNG to `public/images/leagues/`, then run `pnpm run images`

### Images

The site loads WebP versions of the league and sponsor PNGs, never the PNGs themselves. `pnpm run images` creates `<name>.webp` (192px wide for leagues, 320px for sponsors, 128px for sponsor icons) and a half-size `<name>-sm.webp` for every PNG that doesn't have up-to-date WebPs yet. Pass `--force` to redo all of them. Commit the PNGs and the WebPs.
