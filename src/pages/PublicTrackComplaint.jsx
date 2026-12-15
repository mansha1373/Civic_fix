import React, { useEffect, useState, useCallback } from "react"
import { Link, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Building2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Check,
  X
} from "lucide-react"
import StatusBadge from "../components/dashboard/StatusBadge.jsx"
import { getPublicComplaintByToken } from "../services/civicfixService.js"

const FALLBACK_COMPLAINT_IMAGE =
  "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80"

const FALLBACK_RESOLUTION_IMAGE =
  "https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&w=800&q=80"

const DEFAULT_STAGE_MESSAGES = {
  Submitted: "Complaint successfully registered in CivicFix.",
  "Under Review": "Municipal authorities are reviewing the complaint.",
  Assigned: "Complaint has been assigned to the responsible department.",
  "In Progress": "Work on the complaint has started.",
  Resolved: "The complaint has been resolved and verified.",
  Closed: "The complaint ticket has been closed.",
  Rejected: "Complaint could not be processed under municipal jurisdiction."
}

const PROGRESS_STEPS = ["Submitted", "Under Review", "In Progress", "Resolved"]

export default function PublicTrackComplaint() {
  const { token } = useParams()
  const [complaint, setComplaint] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [selectedImage, setSelectedImage] = useState("")

  const loadTicket = useCallback(
    async ({ silent = false } = {}) => {
      if (!token) {
        setError("This tracking link is invalid or incomplete.")
        setLoading(false)
        return
      }

      if (silent) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError("")

      try {
        const data = await getPublicComplaintByToken(token)
        setComplaint(data)
        setSelectedImage(data.image || data.images?.[0] || "")
      } catch (err) {
        setComplaint(null)
        setError(err.message || "This tracking link is invalid, expired, or has been revoked.")
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [token]
  )

  useEffect(() => {
    loadTicket({ silent: false })
  }, [loadTicket])

  const timelineEvents =
    complaint?.timeline && complaint.timeline.length > 0
      ? complaint.timeline
      : complaint
        ? [
            {
              stage: complaint.status || "Submitted",
              status: complaint.status || "Submitted",
              step: complaint.status || "Submitted",
              date: `${complaint.submittedDate}${complaint.submittedTime ? `, ${complaint.submittedTime}` : ""}`,
              done: true,
              message:
                DEFAULT_STAGE_MESSAGES[complaint.status] ||
                "Complaint recorded in CivicFix."
            }
          ]
        : []

  const images =
    complaint?.images && complaint.images.length > 0
      ? complaint.images
      : complaint?.image
        ? [complaint.image]
        : []

  const activePhoto = selectedImage || images[0] || ""
  const isRejected = (complaint?.status || "").toLowerCase() === "rejected"
  const activeStepIndex = PROGRESS_STEPS.findIndex(
    (s) => s.toLowerCase() === (complaint?.status || "").toLowerCase()
  )

  return (
    <div className="cf-public-track-page">
      {/* Public Top Navigation Bar */}
      <header className="cf-public-topbar">
        <div className="cf-public-topbar-inner">
          <Link to="/" className="cf-public-brand">
            CivicFix<span>.</span>
          </Link>
          <div className="cf-public-topbar-actions">
            <span className="cf-public-verified-pill">
              <ShieldCheck size={14} />
              <span>Public Ticket Tracker</span>
            </span>
            <Link to="/" className="cf-public-home-btn">
              <ArrowLeft size={15} />
              <span>Back to CivicFix</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="cf-public-track-container">
        {loading ? (
          <div className="cf-public-state-card">
            <div className="cf-public-spinner" />
            <h2>Loading Complaint Ticket...</h2>
            <p>Retrieving live status and timeline from CivicFix records.</p>
          </div>
        ) : error || !complaint ? (
          <div className="cf-public-state-card error">
            <div className="cf-public-error-icon">
              <AlertCircle size={28} />
            </div>
            <h2>Tracking Link Unavailable</h2>
            <p>
              {error ||
                "This public tracking link is invalid, expired, or has been revoked by the complaint owner."}
            </p>
            <Link to="/" className="cf-button">
              <ArrowLeft size={16} />
              <span>Return to CivicFix Home</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Ticket Header + Current Status Summary */}
            <section className="cf-public-header-card">
              <div className="cf-public-header-top">
                <div>
                  <span className="cf-public-eyebrow">Official CivicFix Ticket Receipt</span>
                  <h1 className="cf-public-heading">Complaint Tracking</h1>
                  <p className="cf-public-subheading">
                    Track the progress of your reported civic issue.
                  </p>
                </div>

                <div className="cf-public-header-right">
                  <div className="cf-public-ticket-box">
                    <span>Ticket ID</span>
                    <strong>{complaint.ticketId}</strong>
                  </div>
                  <button
                    type="button"
                    className="cf-public-refresh-btn"
                    onClick={() => loadTicket({ silent: true })}
                    disabled={refreshing}
                    title="Fetch latest status updates"
                  >
                    <RefreshCw size={14} className={refreshing ? "cf-spin" : ""} />
                    <span>{refreshing ? "Refreshing..." : "Refresh Status"}</span>
                  </button>
                </div>
              </div>

              <div className="cf-public-status-banner">
                <div className="cf-public-status-summary">
                  <span className="cf-public-status-label">Current Status</span>
                  <StatusBadge status={complaint.status} />
                </div>

                <div className="cf-public-header-meta">
                  <span>
                    <Calendar size={14} />
                    Submitted: {complaint.submittedDate}
                    {complaint.submittedTime ? ` at ${complaint.submittedTime}` : ""}
                  </span>
                  <span>
                    <Clock size={14} />
                    Last Updated: {complaint.lastUpdated}
                    {complaint.lastUpdatedTime ? `, ${complaint.lastUpdatedTime}` : ""}
                  </span>
                </div>
              </div>

              {/* Compact Progress Step Strip */}
              {!isRejected && (
                <div className="cf-public-progress-strip" aria-label="Complaint lifecycle progress">
                  {PROGRESS_STEPS.map((stepName, idx) => {
                    const completed = activeStepIndex >= idx
                    const current = activeStepIndex === idx
                    return (
                      <div
                        key={stepName}
                        className={`cf-public-progress-node ${completed ? "done" : ""} ${
                          current ? "current" : ""
                        }`}
                      >
                        <div className="cf-public-progress-dot">
                          {completed ? <Check size={12} /> : idx + 1}
                        </div>
                        <span>{stepName}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Two-Column Details + Timeline */}
            <div className="cf-public-grid">
              <div className="cf-public-col-main">
                {/* Complaint Details Card */}
                <section className="cf-public-card">
                  <div className="cf-public-card-head">
                    <span className="cf-category-tag">{complaint.category}</span>
                    <span className="cf-public-dept-pill">
                      <Building2 size={13} />
                      <span>{complaint.department}</span>
                    </span>
                  </div>

                  <h2 className="cf-public-issue-title">{complaint.title}</h2>
                  <p className="cf-public-issue-desc">{complaint.description}</p>

                  <div className="cf-public-detail-meta-grid">
                    <div className="cf-public-meta-item">
                      <MapPin size={16} />
                      <div>
                        <span>Reported Location</span>
                        <strong>{complaint.location}</strong>
                      </div>
                    </div>
                    <div className="cf-public-meta-item">
                      <Calendar size={16} />
                      <div>
                        <span>Date Submitted</span>
                        <strong>{complaint.submittedDate}</strong>
                      </div>
                    </div>
                  </div>

                  {activePhoto && (
                    <div className="cf-public-media-wrap">
                      <h3 className="cf-public-section-label">Uploaded Complaint Evidence</h3>
                      <div className="cf-public-media-frame">
                        <img
                          src={activePhoto}
                          alt={complaint.title}
                          onError={(e) => {
                            e.target.src = FALLBACK_COMPLAINT_IMAGE
                          }}
                        />
                      </div>
                      {images.length > 1 && (
                        <div className="cf-detail-thumb-strip">
                          {images.map((imgUrl, idx) => (
                            <button
                              type="button"
                              key={idx}
                              className={`cf-detail-thumb-btn ${
                                activePhoto === imgUrl ? "active" : ""
                              }`}
                              onClick={() => setSelectedImage(imgUrl)}
                            >
                              <img src={imgUrl} alt={`Evidence ${idx + 1}`} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* Resolution Information (Shown ONLY after Resolved) */}
                {complaint.status === "Resolved" && complaint.resolution && (
                  <section className="cf-public-card cf-public-resolution-card">
                    <div className="cf-public-card-head">
                      <div className="cf-public-resolution-heading">
                        <CheckCircle2 size={20} />
                        <h3>Resolution Details</h3>
                      </div>
                      <StatusBadge status="Resolved" />
                    </div>

                    <div className="cf-resolution-meta-box">
                      <div className="cf-resolution-date-row">
                        <span>Resolved On</span>
                        <span>{complaint.resolution.date || complaint.lastUpdated}</span>
                      </div>
                      {complaint.resolution.message && (
                        <p className="cf-resolution-desc">{complaint.resolution.message}</p>
                      )}
                    </div>

                    {(complaint.resolution.beforeImage || complaint.resolution.afterImage) && (
                      <div className="cf-before-after-grid" style={{ marginTop: "14px" }}>
                        {complaint.resolution.beforeImage && (
                          <div className="cf-before-after-pane">
                            <img
                              src={complaint.resolution.beforeImage}
                              alt="Before civic repair"
                              onError={(e) => {
                                e.target.src = FALLBACK_COMPLAINT_IMAGE
                              }}
                            />
                            <span className="cf-before-tag">BEFORE</span>
                          </div>
                        )}
                        {complaint.resolution.afterImage && (
                          <div className="cf-before-after-pane">
                            <img
                              src={complaint.resolution.afterImage}
                              alt="After civic resolution"
                              onError={(e) => {
                                e.target.src = FALLBACK_RESOLUTION_IMAGE
                              }}
                            />
                            <span className="cf-after-tag">AFTER RESOLUTION</span>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* Complaint Tracking Timeline */}
              <aside className="cf-public-col-side">
                <section className="cf-public-card">
                  <div className="cf-detail-card-head-row">
                    <h3 className="cf-detail-card-title">Complaint Tracking Timeline</h3>
                    <span className="cf-photo-count-badge">Live Record</span>
                  </div>

                  <div className="cf-timeline-stepper">
                    {timelineEvents.map((item, idx) => {
                      const isDone = Boolean(item.done)
                      const isStepRejected =
                        (item.stage || "").toLowerCase() === "rejected" ||
                        (isRejected && idx === timelineEvents.length - 1)
                      const stageTitle = item.step || item.stage || item.status
                      const stageStatus = item.status || item.stage
                      const stageMsg =
                        item.message || DEFAULT_STAGE_MESSAGES[stageStatus] || ""

                      return (
                        <div
                          key={`${stageTitle}-${idx}`}
                          className={`cf-timeline-step ${isDone ? "done" : "pending"} ${
                            isStepRejected ? "rejected" : ""
                          }`}
                        >
                          <div className="cf-timeline-indicator">
                            <div className="cf-timeline-dot">
                              {isStepRejected ? (
                                <X size={13} />
                              ) : isDone ? (
                                <Check size={13} />
                              ) : (
                                idx + 1
                              )}
                            </div>
                            {idx < timelineEvents.length - 1 && (
                              <div className="cf-timeline-line" />
                            )}
                          </div>

                          <div className="cf-timeline-step-content">
                            <div className="cf-step-top">
                              <strong className="cf-step-name">
                                {stageStatus}
                                {stageTitle && stageTitle !== stageStatus
                                  ? ` · ${stageTitle}`
                                  : ""}
                              </strong>
                              <span className="cf-step-date">{item.date}</span>
                            </div>
                            {stageMsg && <p className="cf-step-desc">{stageMsg}</p>}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
