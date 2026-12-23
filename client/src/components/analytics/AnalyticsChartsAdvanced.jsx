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
  Line,
  Legend
} from "recharts";

import Card from "../ui/Card";
import { RISK_COLORS, STATUS_COLORS } from "../../config/constants";
import { formatLabel } from "../../utils/format";

const TOOLTIP_STYLE = {
  backgroundColor: "#111827",
  border: "1px solid #334155",
  borderRadius: "8px",
  color: "#f8fafc",
  fontSize: "12px"
};

const OUTCOME_COLORS = {
  accepted: "#22c55e",
  modified_accepted: "#14b8a6",
  rejected: "#ef4444",
  pending: "#64748b"
};

function EmptyChart({ message = "No data available for the selected filters." }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-border/70 bg-background/40 px-4 text-center text-xs text-muted">
      {message}
    </div>
  );
}

export default function AnalyticsChartsAdvanced({ metrics, trends }) {
  if (!metrics) return null;

  const riskData = (metrics.riskDistribution || []).map(item => ({
    name: formatLabel(item.key),
    key: item.key,
    value: item.value,
    color: RISK_COLORS[item.key] || "#94a3b8"
  }));

  const statusData = (metrics.statusDistribution || []).map(item => ({
    name: formatLabel(item.key),
    key: item.key,
    count: item.count,
    color: STATUS_COLORS[item.key] || "#94a3b8"
  }));

  const outcomeData = (metrics.outcomeDistribution || []).map(item => ({
    name: formatLabel(item.key),
    key: item.key,
    count: item.count,
    color: OUTCOME_COLORS[item.key] || "#94a3b8"
  }));

  const toolData = metrics.aiToolDistribution || [];
  const series = trends?.series || [];
  const hasActivities = metrics.totalActivities > 0;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Risk distribution donut */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Risk Distribution</h2>
          <p className="mt-0.5 text-xs text-muted">Server-classified risk levels across matching records.</p>
        </div>

        {!hasActivities ? (
          <EmptyChart />
        ) : (
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-60 w-full" aria-label="Risk distribution donut chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskData}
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
                    {riskData.map(entry => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-2.5 text-xs">
              {riskData.map(item => {
                const percent = metrics.totalActivities > 0
                  ? Math.round((item.value / metrics.totalActivities) * 100)
                  : 0;
                return (
                  <li key={item.key} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-foreground">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-semibold text-foreground">
                      {item.value} <span className="font-normal text-muted">({percent}%)</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>

      {/* 2. Activity status chart */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Activity Status</h2>
          <p className="mt-0.5 text-xs text-muted">Lifecycle distribution of matching activities.</p>
        </div>

        {!hasActivities ? (
          <EmptyChart />
        ) : (
          <div className="h-60 w-full" aria-label="Activity status bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1e293b" }} />
                <Bar dataKey="count" name="Activities" radius={[6, 6, 0, 0]}>
                  {statusData.map(entry => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 3. Review outcomes chart */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Review Outcomes</h2>
          <p className="mt-0.5 text-xs text-muted">Independent human review decisions vs. pending activities.</p>
        </div>

        {!hasActivities ? (
          <EmptyChart />
        ) : (
          <div className="h-60 w-full" aria-label="Review outcome bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outcomeData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1e293b" }} />
                <Bar dataKey="count" name="Activities" radius={[6, 6, 0, 0]}>
                  {outcomeData.map(entry => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 4. AI Tool usage chart */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">AI Tool Usage</h2>
          <p className="mt-0.5 text-xs text-muted">Recorded assistant usage counts (sample sizes, not rankings).</p>
        </div>

        {toolData.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-60 w-full" aria-label="AI tool usage chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={toolData} layout="vertical" margin={{ top: 4, right: 20, left: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fill: "#f8fafc", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#1e293b" }} />
                <Bar dataKey="count" name="Activities" fill="#60a5fa" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 5. Activity volume trend */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Activity Volume Trend</h2>
          <p className="mt-0.5 text-xs text-muted">
            Activities created vs. completed per {trends?.interval || "day"} (UTC). Missing periods show 0.
          </p>
        </div>

        {series.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-64 w-full" aria-label="Activity volume trend chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="created" name="Created" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="completed" name="Completed" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 6. Verification coverage trend */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Verification Coverage by Period</h2>
          <p className="mt-0.5 text-xs text-muted">
            Current coverage grouped by creation date &amp; completed coverage by completion date (not historical snapshots).
          </p>
        </div>

        {series.length === 0 ? (
          <EmptyChart />
        ) : (
          <div className="h-64 w-full" aria-label="Verification coverage trend chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => value === null ? ["No data", ""] : [`${value}%`, ""]} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="averageCurrentCoverageByCreation" name="Current (by created)" stroke="#14b8a6" strokeWidth={2} connectNulls={false} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="averageCompletedCoverage" name="Completed (by completed)" stroke="#f59e0b" strokeWidth={2} connectNulls={false} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 7. Risk distribution over time */}
      {series.length > 0 && (
        <Card className="space-y-4 lg:col-span-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">Risk Distribution Over Time</h2>
            <p className="mt-0.5 text-xs text-muted">
              Activities grouped by creation {trends?.interval || "day"} and server-assigned risk level (UTC).
            </p>
          </div>
          <div className="h-64 w-full" aria-label="Risk distribution over time stacked bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="riskLow" stackId="risk" name="Low" fill={RISK_COLORS.low} />
                <Bar dataKey="riskMedium" stackId="risk" name="Medium" fill={RISK_COLORS.medium} />
                <Bar dataKey="riskHigh" stackId="risk" name="High" fill={RISK_COLORS.high} />
                <Bar dataKey="riskCritical" stackId="risk" name="Critical" fill={RISK_COLORS.critical} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}
