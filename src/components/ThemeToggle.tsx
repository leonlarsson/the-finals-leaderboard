import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

// Styled for the dark masthead in both themes
export const ThemeToggle = () => {
  const { selectedTheme, setSelectedTheme } = useTheme();

  return (
    <button
      title="Toggle theme"
      className="relative grid size-9 place-items-center max-sm:size-10 text-white/55 transition-colors hover:bg-white/10 hover:text-white"
      onClick={() =>
        setSelectedTheme(selectedTheme === "dark" ? "light" : "dark")
      }
    >
      <Sun className="size-[18px] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />

      <Moon className="absolute size-[18px] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />

      <span className="sr-only">Toggle theme</span>
    </button>
  );
};

export default ThemeToggle;
