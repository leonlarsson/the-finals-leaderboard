type LeagueImageProps = {
  league: string;
  size?: number;
};

export default ({ league, size = 60 }: LeagueImageProps) => {
  const path = `/images/leagues/${league.toLowerCase().replace(" ", "-")}`;

  return (
    <img
      className="inline"
      draggable={false}
      title={`${league} league`}
      width={size}
      height={size}
      alt={`${league} league`}
      loading="lazy"
      decoding="async"
      src={`${path}.webp`}
      srcSet={`${path}-sm.webp 96w, ${path}.webp 192w`}
      sizes={`${size}px`}
    />
  );
};
