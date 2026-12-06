# Ideas

Things that could make the site better, roughly in priority order. None of them need new stored data: the site doesn't keep any history of its own, so every idea uses what the API already returns, including past seasons' final leaderboards.

## Features

### Link previews for players and clubs

When a player or club link is pasted in Discord, X and similar, show a card image with the name, rank, league badge, rank score and club tag instead of the generic site preview. Render the images on the edge in the Cloudflare Worker and set the page's `og:image` and `twitter:image` per URL. Every shared link then advertises the site.

### "What do I need" on player pages

Show the gap to the next league threshold, to the player one rank above, and to the Ruby cutoff, e.g. "1,240 RS to Ruby". The league thresholds are already worked out for the stats panel (`LeaderboardStatsPanel`).

### Stream overlay

A bare page such as `/overlay/player/<name>` with a transparent background showing current rank, league and 24h change, refreshing every few minutes. Streamers add it to OBS as a browser source.

### Season-by-season career summary

Players appear on each past season's final leaderboard, so a strip of their best rank per season (S1 to S12, with a league badge each) gives a career view without tracking anything new. This uses past seasons' final standings, not day-to-day history, so it isn't the rejected "player graphs" idea.

### Season recap cards

At the end of a season, a shareable "your Season N" card: final rank, peak league, club and percentile. Reuses the link preview image rendering.

### Club rivals

On a club page, show the clubs ranked just above and below on each leaderboard, with the gap to each.

## Design

### Player page header like a broadcast name card

A large league badge, the name in the headline face, and platform names and club styled as a lower-third, like the game's contestant intros. Player pages get shared the most.

### 24h movers ticker

A thin strip under the home page band with the biggest climbers, styled like a broadcast ticker. Optional.

### A proper 404 page

Some game flavour instead of the plain not-found state.

## Ruled out

- **Storing history** (rank graphs over time, name history): the site won't keep any data of its own.
- **Hover animations on the red band**: tried a cursor-reactive logo pattern and decided against it. The band keeps the static logo pattern.
