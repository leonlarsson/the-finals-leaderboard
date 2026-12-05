import { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  darkMode: ["class"],
  // Touch screens keep :hover on the last tapped element, so hover styles stuck after scrolling
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        saira: ["Saira", "Saira Fallback", "sans-serif"],
      },
      colors: {
        "brand-red": "#d31f3c",
        "brand-purple": "#39015c",
        ink: "#0c0a0e",
        up: "hsl(var(--up))",
        pip: "#f5b400",
        // Retuned so existing neutral-* classes match the theme tokens
        neutral: {
          50: "#faf7f8",
          100: "#f1ecee",
          200: "#e3dbdf",
          300: "#c9c0c7",
          400: "#9f97a3",
          500: "#7a727f",
          600: "#5a535f",
          700: "#3a3540",
          800: "#2b2731",
          900: "#201d24",
          950: "#17151a",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      // Hard edges everywhere; rounded-full is left alone for dots
      borderRadius: {
        DEFAULT: "0px",
        sm: "0px",
        md: "0px",
        lg: "var(--radius)",
        xl: "2px",
        "2xl": "2px",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    // For hover styles written as arbitrary variants, which hoverOnlyWhenSupported does not cover
    plugin(({ addVariant }) => {
      addVariant("mouse", "@media (hover: hover) and (pointer: fine)");
    }),
  ],
};

export default config;
