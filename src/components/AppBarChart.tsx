import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { lazyWithPreload } from "@/utils/lazyWithPreload";
import type { AppBarChartProps } from "./AppBarChartContent";

export const chartBoxClass = "my-2 h-[440px] w-full";

// recharts is the largest dependency, so it only loads once a chart renders
const { Component: AppBarChartContent, preload: preloadAppBarChart } =
  lazyWithPreload(() =>
    import("./AppBarChartContent").then((module) => module.AppBarChartContent),
  );

export { preloadAppBarChart };

export const AppBarChart = (props: AppBarChartProps) => (
  <Suspense fallback={<div className={cn(chartBoxClass, props.className)} />}>
    <AppBarChartContent {...props} />
  </Suspense>
);
