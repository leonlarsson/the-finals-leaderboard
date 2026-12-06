import * as React from "react"
import { Tabs as TabsPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

const TabsList = ({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) => (
  <TabsPrimitive.List
    className={cn(
      "inline-flex h-11 items-stretch text-muted-foreground",
      className
    )}
    {...props}
  />
)

const TabsTrigger = ({
  className,
  onMouseDown,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) => (
  <TabsPrimitive.Trigger
    // No TabsContent is rendered anywhere, so the id Radix points to doesn't exist
    aria-controls={undefined}
    onMouseDown={(event) => {
      // Radix focuses the tab from script on click, which browsers style as keyboard focus
      event.currentTarget.focus({ focusVisible: false })
      onMouseDown?.(event)
    }}
    className={cn(
      "relative inline-flex items-center justify-center whitespace-nowrap px-4 text-[17px] font-bold uppercase transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:bg-transparent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35 data-[state=active]:text-foreground data-[state=active]:after:bg-brand-red",
      className
    )}
    {...props}
  />
)

const TabsContent = ({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) => (
  <TabsPrimitive.Content
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
)

export { Tabs, TabsList, TabsTrigger, TabsContent }
