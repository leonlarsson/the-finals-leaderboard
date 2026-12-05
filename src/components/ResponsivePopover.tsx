import { ReactNode, useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/useMediaQuery";

/** A popover on larger screens and a bottom sheet on phones, where popovers get cramped. */
export const ResponsivePopover = ({
  trigger,
  title,
  children,
  className,
  align = "start",
  open: controlledOpen,
  onOpenChange,
}: {
  /** Must accept a ref and click handler, like a button. */
  trigger: ReactNode;
  /** Heading of the bottom sheet. */
  title: string;
  children: ReactNode;
  /** Classes for the desktop popover. */
  className?: string;
  align?: "start" | "center" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) => {
  const isMobile = useIsMobile();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  if (isMobile) {
    return (
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        trigger={trigger}
      >
        {children}
      </BottomSheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>

      <PopoverContent align={align} className={className}>
        {children}
      </PopoverContent>
    </Popover>
  );
};
