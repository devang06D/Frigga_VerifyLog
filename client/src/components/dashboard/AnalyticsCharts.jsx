import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line
} from "recharts";

import Card from "../ui/Card";

const TOOLTIP_STYLE = {
  backgroundColor: "#111827",
  border: "1px solid #334155",
  borderRadius: "8px",
  color: "#f8fafc",
  fontSize: "12px"
};

function EmptyChart({ message = "No data available in the selected scope." }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-border/70 bg-background/40 px-4 text-center text-xs text-muted">
      {message}
    </div>
  );
}

export default function AnalyticsCharts({ metrics }) {
  const hasActivities = metrics.totalActivities > 0;
  const riskHasData = metrics.riskDistribution.some(item => item.value > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Risk distribution donut */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Risk Distribution
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Server-classified risk levels across active activities.
          </p>
        </div>

        {!riskHasData ? (
          <EmptyChart />
        ) : (
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.riskDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    stroke="#0b1120"
                    strokeWidth={2}
                  >
                    {metrics.riskDistribution.map(entry => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-2.5 text-xs">
              {metrics.riskDistribution.map(item => {
                const percent = metrics.totalActivities > 0
                  ? Math.round((item.value / metrics.totalActivities) * 100)
                  : 0;
                return (
                  <li key={item.key} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-foreground">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-semibold text-foreground">
                      {item.value}{" "}
                      <span className="font-normal text-muted">({percent}%)</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>

      {/* 2. Activity status distribution bar */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Activity Status Distribution
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Current lifecycle stage of recorded activities.
          </p>
        </div>

        {!hasActivities ? (
          <EmptyChart />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.statusDistribution}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1e293b" }} />
                <Bar dataKey="count" name="Activities" radius={[6, 6, 0, 0]}>
                  {metrics.statusDistribution.map(entry => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 3. Verification coverage trend */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Verification Coverage Trend
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Current coverage grouped by creation date (not historical event snapshots). Measures requirement completion, not AI correctness.
          </p>
        </div>

        {metrics.coverageTrend.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={metrics.coverageTrend}
                margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={val => `${val}%`}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value}%`, "Avg. current coverage"]}
                />
                <Line
                  type="monotone"
                  dataKey="averageCoverage"
                  stroke="#14b8a6"
                  strokeWidth={2.5}
                  dot={{ fill: "#14b8a6", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 4. AI tool usage distribution */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            AI Tool Usage
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Distribution of AI assistants across recorded activities.
          </p>
        </div>

        {metrics.toolUsage.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.toolUsage}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={100}
                  tick={{ fill: "#f8fafc", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1e293b" }} />
                <Bar
                  dataKey="count"
                  name="Activities"
                  fill="#60a5fa"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
