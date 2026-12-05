import { LucideIcon } from "lucide-react";

/** Empty state for a whole tab or section */
export const ClubEmptyState = ({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) => (
  <div className="flex flex-col items-center gap-3 border bg-card px-5 py-10 text-center sm:py-12">
    <Icon className="size-9 text-muted-foreground/60" strokeWidth={1.5} />

    <p className="tf-title text-balance text-lg">{title}</p>

    <p className="max-w-sm text-pretty text-sm text-muted-foreground">
      {description}
    </p>
  </div>
);
