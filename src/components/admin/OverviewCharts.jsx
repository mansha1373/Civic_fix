import React, { useState } from "react"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts"
import { BarChart3, AlertCircle, RefreshCw } from "lucide-react"

const TOOLTIP_STYLE = {
  backgroundColor: "#59343B",
  borderRadius: "12px",
  border: "none",
  color: "#FFF9EA",
  fontSize: "12px"
}

function ChartEmptyState({ message = "No complaint data available in MongoDB Atlas yet." }) {
  return (
    <div className="h-64 w-full flex flex-col items-center justify-center text-center px-4 bg-[#FFF9EA]/40 rounded-xl border border-dashed border-[#EAE3D5]">
      <BarChart3 className="w-8 h-8 text-[#8A5962] mb-2 opacity-70" />
      <p className="text-xs font-semibold text-[#59343B]">{message}</p>
      <p className="text-[11px] text-[#695154] mt-0.5">
        Charts will populate automatically as citizen reports are submitted and processed.
      </p>
    </div>
  )
}

function ChartLoadingState() {
  return (
    <div className="h-64 w-full flex flex-col items-center justify-center bg-[#FFF9EA]/30 rounded-xl border border-[#EAE3D5]">
      <div className="w-7 h-7 border-[3px] border-[#EAE3D5] border-t-[#59343B] rounded-full animate-spin mb-2" />
      <p className="text-xs font-semibold text-[#695154]">Loading live MongoDB analytics...</p>
    </div>
  )
}

export default function OverviewCharts({
  backendStats = null,
  loading = false,
  error = "",
  onRetry
}) {
  const [timeGranularity, setTimeGranularity] = useState("daily") // "daily" (14d) or "monthly" (current year)

  const stats = backendStats?.stats || {}
  const totalComplaints = stats.total || 0
  const monthlyTrend = backendStats?.monthlyTrend || []
  const dailyTrend = backendStats?.dailyTrend || []
  const statusDistribution = (backendStats?.statusDistribution || []).filter((s) => s.value > 0)
  const categoryStats = backendStats?.categoryStats || []

  const timeSeriesData = timeGranularity === "daily" ? dailyTrend : monthlyTrend
  const currentYear = new Date().getFullYear()

  if (loading && !backendStats) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl border border-[#EAE3D5] shadow-civic">
            <ChartLoadingState />
          </div>
        ))}
      </div>
    )
  }

  if (error && !backendStats) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-[#EFC3C6] shadow-civic text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-[#8C2329] mx-auto" />
        <p className="text-sm font-bold text-[#281719]">Failed to Load Overview Analytics</p>
        <p className="text-xs text-[#695154]">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#59343B] text-white text-xs font-bold hover:opacity-90 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Analytics</span>
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Complaints Over Time (Daily / Monthly Real Timestamps) */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE3D5] shadow-civic">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h4 className="text-base font-bold text-[#281719] font-serif">
              Complaints Over Time
            </h4>
            <p className="text-xs text-[#695154]">
              Submitted issues vs resolved cases from MongoDB timestamps
            </p>
          </div>
          <div className="inline-flex items-center bg-[#FFF9EA] border border-[#EAE3D5] rounded-lg p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTimeGranularity("daily")}
              className={`px-2.5 py-1 rounded-md font-bold transition ${
                timeGranularity === "daily"
                  ? "bg-[#59343B] text-white"
                  : "text-[#59343B] hover:text-[#281719]"
              }`}
            >
              Last 14 Days
            </button>
            <button
              type="button"
              onClick={() => setTimeGranularity("monthly")}
              className={`px-2.5 py-1 rounded-md font-bold transition ${
                timeGranularity === "monthly"
                  ? "bg-[#59343B] text-white"
                  : "text-[#59343B] hover:text-[#281719]"
              }`}
            >
              {currentYear} Monthly
            </button>
          </div>
        </div>

        {totalComplaints === 0 || timeSeriesData.length === 0 ? (
          <ChartEmptyState message="No complaint submissions recorded in this period." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timeSeriesData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE3D5" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10.5, fill: "#695154" }}
                  axisLine={{ stroke: "#EAE3D5" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#695154" }}
                  axisLine={{ stroke: "#EAE3D5" }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                <Bar
                  dataKey="filed"
                  name="Complaints Submitted"
                  fill="#59343B"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="resolved"
                  name="Resolved Cases"
                  fill="#FFD20A"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Complaint Status Distribution (Donut Chart) */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE3D5] shadow-civic">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-base font-bold text-[#281719] font-serif">
              Complaint Status Distribution
            </h4>
            <p className="text-xs text-[#695154]">
              Live breakdown across Submitted, Under Review, In Progress, Resolved &amp; Rejected
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#59343B] bg-[#FFF9EA] border border-[#EAE3D5] px-2.5 py-1 rounded-lg">
            {totalComplaints} Total
          </span>
        </div>

        {totalComplaints === 0 || statusDistribution.length === 0 ? (
          <ChartEmptyState message="No complaint statuses to display yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  cx="50%"
                  cy="46%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {statusDistribution.map((entry, idx) => (
                    <Cell
                      key={`status-${idx}`}
                      fill={entry.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => {
                    const pct = totalComplaints > 0 ? ((value / totalComplaints) * 100).toFixed(1) : "0.0"
                    return [`${value} (${pct}%)`, name]
                  }}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(val) => (
                    <span className="text-[11px] font-semibold text-[#281719]">{val}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Category-Wise Complaints */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE3D5] shadow-civic">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-base font-bold text-[#281719] font-serif">
              Category-Wise Complaints
            </h4>
            <p className="text-xs text-[#695154]">
              Resolved vs unresolved volume grouped by issue category
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#59343B] bg-[#FFF9EA] border border-[#EAE3D5] px-2.5 py-1 rounded-lg">
            {categoryStats.length} Categories
          </span>
        </div>

        {categoryStats.length === 0 ? (
          <ChartEmptyState message="No categorized complaints stored in MongoDB yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryStats}
                margin={{ top: 10, right: 10, left: -20, bottom: 18 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE3D5" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#695154" }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  axisLine={{ stroke: "#EAE3D5" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#695154" }}
                  axisLine={{ stroke: "#EAE3D5" }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }} />
                <Bar
                  dataKey="resolved"
                  stackId="cat"
                  name="Resolved"
                  fill="#236336"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="unresolved"
                  stackId="cat"
                  name="Unresolved"
                  fill="#FFD20A"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Resolution Analytics & Backlog Clearance Trend */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE3D5] shadow-civic">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h4 className="text-base font-bold text-[#281719] font-serif">
              Resolution Analytics &amp; Backlog Trend
            </h4>
            <p className="text-xs text-[#695154]">
              Resolved vs unresolved cases ({stats.resolved || 0} resolved / {stats.unresolved || 0} active)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#1E5C31] bg-[#EBF5EE] border border-[#C3E4CD] px-2.5 py-1 rounded-lg">
              {stats.resolutionRate || "0.0%"} Resolved
            </span>
            {stats.avgResolutionDays !== null && stats.avgResolutionDays !== undefined && (
              <span className="text-[11px] font-bold text-[#59343B] bg-[#FFF9EA] border border-[#EAE3D5] px-2.5 py-1 rounded-lg">
                Avg {stats.avgResolutionDays}d
              </span>
            )}
          </div>
        </div>

        {totalComplaints === 0 || timeSeriesData.length === 0 ? (
          <ChartEmptyState message="No resolution trend data available yet." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={timeSeriesData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE3D5" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10.5, fill: "#695154" }}
                  axisLine={{ stroke: "#EAE3D5" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#695154" }}
                  axisLine={{ stroke: "#EAE3D5" }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved Cases"
                  stroke="#236336"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#236336" }}
                />
                <Line
                  type="monotone"
                  dataKey="pending"
                  name="Unresolved Backlog"
                  stroke="#FFD20A"
                  strokeWidth={2.5}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: "#FFD20A" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
