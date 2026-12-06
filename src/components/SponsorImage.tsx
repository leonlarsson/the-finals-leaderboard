import { CSSProperties } from "react";
import { useTheme } from "./ThemeProvider";

type SponsorImageProps = {
  sponsor: string;
  useIcon?: boolean;
  size?: number;
};

const sponsors = [
  "holtow",
  "iseul-t",
  "engimo",
  "dissun",
  "vaiiya",
  "alfa acta",
  "ospuze",
  "cns",
  "trentila",
  "volpe",
] as const;

type SponsorStyle = Record<
  (typeof sponsors)[number],
  Record<"regular" | "icon", Record<"light" | "dark", CSSProperties>>
>;

const styles = {
  holtow: {
    regular: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  "iseul-t": {
    regular: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  engimo: {
    regular: {
      light: { backgroundColor: "#d31f3c", padding: 4 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  dissun: {
    regular: {
      light: { backgroundColor: "#d31f3c", padding: 4 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  vaiiya: {
    regular: {
      light: { backgroundColor: "#d31f3c", padding: 4 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "white", padding: 0 },
    },
  },
  "alfa acta": {
    regular: {
      light: { backgroundColor: "#d31f3c", padding: 2 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      // Might go dark background for light theme
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  ospuze: {
    regular: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  cns: {
    regular: {
      light: { backgroundColor: "inherit", padding: 6 },
      dark: { backgroundColor: "inherit", padding: 6 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  trentila: {
    regular: {
      light: { backgroundColor: "#d31f3c", padding: 6 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
  volpe: {
    regular: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
    icon: {
      light: { backgroundColor: "inherit", padding: 0 },
      dark: { backgroundColor: "inherit", padding: 0 },
    },
  },
} satisfies SponsorStyle;

export const SponsorImage = ({
  sponsor,
  useIcon,
  size = useIcon ? 20 : 60,
}: SponsorImageProps) => {
  const { selectedTheme } = useTheme();

  if (!sponsors.includes(sponsor.toLowerCase() as (typeof sponsors)[number])) {
    return null;
  }

  const style =
    styles[sponsor.toLowerCase() as keyof typeof styles][
      useIcon ? "icon" : "regular"
    ];

  const path = `/images/sponsors/sponsor-${sponsor.toLowerCase().replace(" ", "_")}${useIcon ? "-icon" : ""}`;
  const fullWidth = useIcon ? 128 : 320;

  return (
    <img
      style={selectedTheme === "light" ? style.light : style.dark}
      draggable={false}
      title={`${sponsor} sponsor`}
      width={size}
      // Icons are square, wordmarks are 641x238
      height={useIcon ? size : Math.round((size * 238) / 641)}
      alt={`${sponsor} sponsor`}
      loading="lazy"
      decoding="async"
      src={`${path}.webp`}
      srcSet={`${path}-sm.webp ${fullWidth / 2}w, ${path}.webp ${fullWidth}w`}
      sizes={`${size}px`}
    />
  );
};
