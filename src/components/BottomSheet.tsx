import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Panel that slides up from the bottom of the screen, used on phones in place of popovers. */
export const BottomSheet = ({
  open,
  onOpenChange,
  title,
  trigger,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  trigger?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
    {trigger && (
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
    )}

    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />

      <DialogPrimitive.Content
        aria-describedby={undefined}
        // Don't pop the keyboard up over the list as soon as it opens
        onOpenAutoFocus={(e) => e.preventDefault()}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col border-t-[3px] border-brand-red bg-popover pb-[env(safe-area-inset-bottom)] font-saira text-popover-foreground shadow-[0_-12px_40px_rgb(0_0_0/0.5)] duration-200 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
          className,
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b py-1 pl-4 pr-1">
          <DialogPrimitive.Title className="tf-title text-base">
            {title}
          </DialogPrimitive.Title>

          <DialogPrimitive.Close
            className="flex size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Close"
          >
            <XIcon className="size-5" />
          </DialogPrimitive.Close>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
          {children}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
