import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

const CHART_CLASS =
  "my-2 h-[440px] w-full [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-neutral-500/10 dark:[&_.recharts-rectangle.recharts-tooltip-cursor]:fill-white/10";

type BaseProps = {
  data: Record<string, string | number>[];
  dataKey: string;
  tooltip: React.ComponentProps<typeof ChartTooltip>["content"];
  yAxisWidth?: number;
  className?: string;
  /** Per-bar fill, e.g. league colors. Defaults to brand red. */
  barColor?: (entry: Record<string, string | number>) => string;
};

type ColumnsProps = BaseProps & {
  orientation?: "columns";
  yAxisFormatter?: (v: number) => string;
  yAxisDomain?: [number, number];
  yAxisTicks?: number[];
};

type BarsProps = BaseProps & {
  orientation: "bars";
  xAxisFormatter?: (v: number) => string;
};

type AppBarChartProps = ColumnsProps | BarsProps;

export const AppBarChart = (props: AppBarChartProps) => {
  const { data, dataKey, tooltip, className, barColor } = props;
  const config = { [dataKey]: { label: dataKey } } satisfies ChartConfig;

  const bar = (
    <Bar
      dataKey={dataKey}
      fill="#d31f3c"
      isAnimationActive
      animationDuration={400}
      radius={0}
      maxBarSize={40}
    >
      {barColor &&
        data.map((entry) => (
          <Cell key={String(entry.name)} fill={barColor(entry)} />
        ))}
    </Bar>
  );

  if (props.orientation === "bars") {
    return (
      <ChartContainer config={config} className={cn(CHART_CLASS, className)}>
        <BarChart layout="vertical" data={data}>
          <CartesianGrid horizontal={false} />

          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tickCount={6}
            tickFormatter={props.xAxisFormatter}
          />

          <YAxis
            type="category"
            dataKey="name"
            width={props.yAxisWidth ?? 100}
            tickLine={false}
            axisLine={false}
          />

          <ChartTooltip content={tooltip} />

          {bar}
        </BarChart>
      </ChartContainer>
    );
  }

  return (
    <ChartContainer config={config} className={cn(CHART_CLASS, className)}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} />

        <XAxis
          dataKey="name"
          tickLine={false}
          axisLine={false}
          angle={-30}
          textAnchor="end"
          height={52}
        />

        <YAxis
          tickCount={6}
          tickFormatter={props.yAxisFormatter}
          width={props.yAxisWidth}
          domain={props.yAxisDomain}
          ticks={props.yAxisTicks}
          interval={props.yAxisTicks ? 0 : undefined}
        />

        <ChartTooltip content={tooltip} />

        {bar}
      </BarChart>
    </ChartContainer>
  );
};
