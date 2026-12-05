import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { modKeyLabel } from "@/utils/platform";

const shortcuts = [
  { key: `${modKeyLabel()} K`, description: "Open command palette" },
  { key: "/", description: "Focus name filter" },
  { key: "← →", description: "Navigate pages" },
  { key: "?", description: "Show this list" },
  { key: "Esc", description: "Clear / close" },
];

export const KeyboardShortcutsDialog = () => {
  const [open, setOpen] = useState(false);

  // Matched on the typed character so it works on any keyboard layout
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;

      if (
        e.key !== "?" ||
        target.closest("input, textarea, [contenteditable]")
      ) {
        return;
      }

      setOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="font-saira sm:max-w-xs">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {shortcuts.map(({ key, description }) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <span className="text-sm text-neutral-600 dark:text-neutral-400">
                {description}
              </span>

              <kbd className="shrink-0 rounded border border-neutral-200 bg-neutral-50 px-2 py-1 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-800">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
