import React, { useState } from "react"
import { useOutletContext } from "react-router-dom"
import {
  FileText,
  Clock,
  Eye,
  Activity,
  CheckCircle2,
  XCircle,
  Plus,
  Download,
  RefreshCw,
  Sparkles,
  AlertCircle
} from "lucide-react"
import { useAdmin } from "../../context/AdminContext.jsx"
import AdminStatCard from "../../components/admin/AdminStatCard.jsx"
import OverviewCharts from "../../components/admin/OverviewCharts.jsx"
import RecentComplaintsTable from "../../components/admin/RecentComplaintsTable.jsx"
import UrgentAlerts from "../../components/admin/UrgentAlerts.jsx"
import DepartmentMiniMeter from "../../components/admin/DepartmentMiniMeter.jsx"
import ComplaintDetailModal from "../../components/admin/ComplaintDetailModal.jsx"
import { exportToCSV } from "../../utils/exportUtils.js"

export default function AdminDashboard() {
  const {
    complaints,
    departments,
    stats,
    backendStats,
    loadingStats,
    statsError,
    refreshAll,
    currentUser
  } = useAdmin()
  const { openNewComplaint } = useOutletContext()
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await refreshAll()
    setRefreshing(false)
  }

  const handleExportSummary = () => {
    const summaryData = complaints.map((c) => ({
      ID: c.id,
      Title: c.title,
      Category: c.category,
      Citizen: c.citizen?.name || "Citizen",
      CitizenPhone: c.citizen?.phone || "",
      Location: typeof c.location === "object" ? (c.location?.address || "") : (c.location || ""),
      Sector: typeof c.location === "object" ? (c.location?.sector || "") : (c.sector || ""),
      Priority: c.priority,
      Status: c.status,
      SubmissionDate: c.submissionDate,
      Department: c.department,
      Officer: c.assignedOfficer
    }))
    exportToCSV(`CivicFix-Complaints-Summary-${new Date().toISOString().split("T")[0]}`, summaryData)
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* 1. Header & Welcome Banner - Deep Burgundy (#59343B) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 p-7 rounded-3xl bg-[#59343B] text-white shadow-xl relative overflow-hidden border border-[#4A282E]">
        {/* Subtle decorative warm accents */}
        <div className="absolute -right-8 -top-8 w-64 h-64 rounded-full bg-[#FFD20A]/10 blur-3xl pointer-events-none" />
        <div className="absolute right-44 -bottom-10 w-44 h-44 rounded-full bg-[#FFF9EA]/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF9EA]/15 border border-[#FFF9EA]/30 text-[#FFD20A] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Civic Governance Command Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-serif text-white">
            Welcome back, {currentUser?.name?.split(" ")[0] || "Administrator"}!
          </h1>
          <p className="text-xs sm:text-sm text-[#EAE3D5] max-w-xl leading-relaxed">
            Live grievance tracking and departmental response overview connected to MongoDB Atlas.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing || loadingStats}
            className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFF9EA] text-xs font-bold border border-white/20 transition active:scale-95 disabled:opacity-60"
            title="Refresh live analytics from MongoDB Atlas"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing || loadingStats ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Refreshing..." : "Refresh Analytics"}</span>
          </button>
          <button
            onClick={handleExportSummary}
            className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFF9EA] text-xs font-bold border border-white/20 transition active:scale-95"
            title="Download CSV report of complaints"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={openNewComplaint}
            className="flex items-center gap-1.5 py-2.5 px-5 rounded-xl bg-[#FFD20A] hover:bg-[#EBBF00] text-[#281719] text-xs font-bold shadow-lg shadow-[#281719]/20 transition active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Log New Issue</span>
          </button>
        </div>
      </div>

      {/* Analytics API Error Alert */}
      {statsError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FAECEE] border border-[#EFC3C6] text-[#8C2329] text-xs flex items-center justify-between gap-3 font-semibold"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Unable to load live analytics: {statsError}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1.5 rounded-lg bg-[#8C2329] text-white font-bold hover:opacity-90 transition"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Key Statistics Cards (100% Live MongoDB Counts) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <AdminStatCard
          title="Total Complaints"
          count={stats.total}
          subtitle={`${stats.totalCitizens || 0} registered citizens`}
          icon={FileText}
          variant="burgundy"
        />
        <AdminStatCard
          title="Submitted"
          count={stats.submitted ?? stats.pending}
          subtitle="Newly filed tickets"
          icon={Clock}
          variant="yellow"
        />
        <AdminStatCard
          title="Under Review"
          count={stats.underReview || 0}
          subtitle="Field officer triage"
          icon={Eye}
          variant="amber"
        />
        <AdminStatCard
          title="In Progress"
          count={stats.inProgress}
          subtitle="Active field execution"
          icon={Activity}
          variant="amber"
        />
        <AdminStatCard
          title="Resolved"
          count={stats.resolved}
          subtitle={`${stats.resolutionRate || "0.0%"} resolution rate`}
          icon={CheckCircle2}
          variant="emerald"
        />
        <AdminStatCard
          title="Rejected"
          count={stats.rejected}
          subtitle="Closed / invalid reports"
          icon={XCircle}
          variant="rose"
        />
      </div>

      {/* 3. Live Recharts Visualizations Grid */}
      <OverviewCharts
        backendStats={backendStats}
        loading={loadingStats}
        error={statsError}
        onRetry={handleRefresh}
      />

      {/* 4. Bottom Grid: Recent Activity, Urgent Alerts & Department Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentComplaintsTable
            complaints={complaints}
            onSelectComplaint={(c) => setSelectedComplaint(c)}
          />
        </div>
        <div className="space-y-6">
          <UrgentAlerts
            complaints={complaints}
            onSelectComplaint={(c) => setSelectedComplaint(c)}
          />
          <DepartmentMiniMeter departments={departments} />
        </div>
      </div>

      {/* 5. Detail Modal for Complaint view/action */}
      {selectedComplaint && (
        <ComplaintDetailModal
          complaint={selectedComplaint}
          isOpen={Boolean(selectedComplaint)}
          onClose={() => setSelectedComplaint(null)}
        />
      )}
    </div>
  )
}
