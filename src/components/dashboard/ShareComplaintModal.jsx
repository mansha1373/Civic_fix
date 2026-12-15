import React, { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import {
  Share2,
  Copy,
  Check,
  X,
  RefreshCw,
  Ban,
  MessageCircle,
  AlertCircle,
  ExternalLink
} from "lucide-react"
import {
  generateComplaintShareLink,
  revokeComplaintShareLink
} from "../../services/civicfixService.js"

/**
 * ShareComplaintModal
 * Generates/reuses a cryptographically secure public tracking URL via backend,
 * supports Clipboard copy, WhatsApp sharing, link regeneration, and revocation.
 */
export default function ShareComplaintModal({ isOpen, onClose, complaint }) {
  const [loading, setLoading] = useState(false)
  const [mutating, setMutating] = useState(false)
  const [shareData, setShareData] = useState(null)
  const [revoked, setRevoked] = useState(false)
  const [error, setError] = useState("")
  const [copyMessage, setCopyMessage] = useState("")
  const [copyError, setCopyError] = useState("")

  const complaintRef = complaint?.id || complaint?.complaintId || complaint?._id

  const buildPublicUrl = useCallback((data) => {
    if (!data?.token) return data?.shareUrl || ""
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin.replace(/\/+$/, "")
        : ""
    if (origin) {
      return `${origin}/track/${data.token}`
    }
    return data.shareUrl || ""
  }, [])

  const fetchOrCreateLink = useCallback(
    async ({ regenerate = false } = {}) => {
      if (!complaintRef) return
      setError("")
      setCopyMessage("")
      setCopyError("")
      if (regenerate) {
        setMutating(true)
      } else {
        setLoading(true)
      }

      try {
        const data = await generateComplaintShareLink(complaintRef, { regenerate })
        setShareData({
          ...data,
          resolvedUrl: buildPublicUrl(data)
        })
        setRevoked(false)
      } catch (err) {
        setError(err.message || "Failed to generate public tracking link.")
      } finally {
        setLoading(false)
        setMutating(false)
      }
    },
    [complaintRef, buildPublicUrl]
  )

  useEffect(() => {
    if (isOpen && complaintRef) {
      setShareData(null)
      setRevoked(false)
      fetchOrCreateLink({ regenerate: false })
    }
  }, [isOpen, complaintRef, fetchOrCreateLink])

  useEffect(() => {
    if (!isOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || !complaint) return null

  const publicUrl = shareData?.resolvedUrl || ""
  const ticketId = shareData?.complaintId || complaint.id || complaint.complaintId || "CF-TICKET"
  const title = shareData?.title || complaint.title || "CivicFix Complaint"

  const handleCopyLink = async () => {
    if (!publicUrl || revoked) return
    setCopyMessage("")
    setCopyError("")

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(publicUrl)
      } else {
        const textArea = document.createElement("textarea")
        textArea.value = publicUrl
        textArea.setAttribute("readonly", "")
        textArea.style.position = "fixed"
        textArea.style.opacity = "0"
        document.body.appendChild(textArea)
        textArea.select()
        const copied = document.execCommand("copy")
        document.body.removeChild(textArea)
        if (!copied) throw new Error("Clipboard write blocked")
      }
      setCopyMessage("Link copied successfully!")
    } catch {
      setCopyError("Clipboard access was blocked by your browser. Please select and copy the link manually.")
    }
  }

  const handleWhatsAppShare = () => {
    if (!publicUrl || revoked) return
    const message =
      `Hello! I have reported a civic issue through CivicFix. You can view my complaint details and track its progress using this link:\n\n` +
      `${publicUrl}\n\n` +
      `Track your complaint with CivicFix.`
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`
    window.open(waUrl, "_blank", "noopener,noreferrer")
  }

  const handleRevokeLink = async () => {
    if (!complaintRef || mutating) return
    setMutating(true)
    setError("")
    setCopyMessage("")
    setCopyError("")

    try {
      await revokeComplaintShareLink(complaintRef)
      setShareData(null)
      setRevoked(true)
    } catch (err) {
      setError(err.message || "Failed to revoke public link.")
    } finally {
      setMutating(false)
    }
  }

  return (
    <div
      className="cf-share-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cf-share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="cf-share-modal-card">
        <div className="cf-share-modal-header">
          <div className="cf-share-modal-title-wrap">
            <div className="cf-share-modal-icon">
              <Share2 size={18} />
            </div>
            <div>
              <h2 id="cf-share-modal-title">Share Your Complaint</h2>
              <p>Anyone with this link can view read-only status updates without signing in.</p>
            </div>
          </div>
          <button
            type="button"
            className="cf-share-close-btn"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cf-share-summary-box">
          <div className="cf-share-summary-row">
            <span className="cf-share-label">Complaint</span>
            <strong className="cf-share-value">{title}</strong>
          </div>
          <div className="cf-share-summary-row">
            <span className="cf-share-label">Ticket ID</span>
            <span className="cf-share-ticket-pill">{ticketId}</span>
          </div>
        </div>

        {loading ? (
          <div className="cf-share-loading-box">
            <div className="cf-share-spinner" />
            <span>Generating secure public tracking link...</span>
          </div>
        ) : error ? (
          <div className="cf-share-alert-error" role="alert">
            <AlertCircle size={17} />
            <div>
              <p>{error}</p>
              <button
                type="button"
                className="cf-share-retry-btn"
                onClick={() => fetchOrCreateLink({ regenerate: false })}
              >
                Try Again
              </button>
            </div>
          </div>
        ) : revoked ? (
          <div className="cf-share-revoked-box">
            <Ban size={20} />
            <div>
              <strong>Public tracking link revoked</strong>
              <p>
                The previous link no longer works. You can generate a new secure link anytime.
              </p>
              <button
                type="button"
                className="cf-button cf-share-generate-btn"
                disabled={mutating}
                onClick={() => fetchOrCreateLink({ regenerate: true })}
              >
                <RefreshCw size={15} />
                <span>{mutating ? "Generating..." : "Generate New Link"}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="cf-share-link-section">
              <label htmlFor="cf-public-track-url" className="cf-share-field-label">
                Public Tracking Link
              </label>
              <div className="cf-share-input-row">
                <input
                  id="cf-public-track-url"
                  type="text"
                  readOnly
                  value={publicUrl}
                  onFocus={(e) => e.target.select()}
                  aria-label="Public Tracking Link"
                />
                {shareData?.token ? (
                  <Link
                    to={`/track/${shareData.token}`}
                    onClick={onClose}
                    className="cf-share-preview-link"
                    title="Open tracking page"
                    aria-label="Open public tracking page"
                  >
                    <ExternalLink size={15} />
                  </Link>
                ) : (
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cf-share-preview-link"
                    title="Open tracking page in a new tab"
                  >
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>

              {copyMessage && (
                <p className="cf-share-copy-success" role="status">
                  <Check size={14} />
                  <span>{copyMessage}</span>
                </p>
              )}
              {copyError && (
                <p className="cf-share-copy-error" role="alert">
                  <AlertCircle size={14} />
                  <span>{copyError}</span>
                </p>
              )}
            </div>

            <div className="cf-share-primary-actions">
              <button
                type="button"
                className="cf-button cf-share-copy-btn"
                onClick={handleCopyLink}
                disabled={!publicUrl}
              >
                {copyMessage ? <Check size={16} /> : <Copy size={16} />}
                <span>{copyMessage ? "Copied!" : "Copy Link"}</span>
              </button>

              <button
                type="button"
                className="cf-share-whatsapp-btn"
                onClick={handleWhatsAppShare}
                disabled={!publicUrl}
              >
                <MessageCircle size={16} />
                <span>Share on WhatsApp</span>
              </button>
            </div>

            <div className="cf-share-security-actions">
              <button
                type="button"
                className="cf-share-text-action"
                onClick={() => fetchOrCreateLink({ regenerate: true })}
                disabled={mutating}
                title="Replace this URL with a fresh token and disable the old link"
              >
                <RefreshCw size={13} />
                <span>{mutating ? "Updating..." : "Regenerate Link"}</span>
              </button>
              <button
                type="button"
                className="cf-share-text-action danger"
                onClick={handleRevokeLink}
                disabled={mutating}
                title="Disable public access for this complaint"
              >
                <Ban size={13} />
                <span>Revoke Link</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
