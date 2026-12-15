import crypto from "crypto"
import Complaint from "../models/Complaint.js"

function getShareSecret() {
  return (
    process.env.PUBLIC_SHARE_SECRET ||
    process.env.JWT_SECRET ||
    "civicfix_secret_jwt_key_fallback_32char"
  )
}

function deriveShareToken(complaintMongoId, nonce) {
  return crypto
    .createHmac("sha256", getShareSecret())
    .update(`${complaintMongoId}:${nonce}`)
    .digest("base64url")
}

function hashShareToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex")
}

function resolvePublicBaseUrl(req) {
  const origin = req.get("origin")
  if (origin) {
    try {
      const parsed = new URL(origin)
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return `${parsed.protocol}//${parsed.host}`
      }
    } catch {
      // Ignore malformed origin header and fall back to configured URL
    }
  }

  const configured = (
    process.env.PUBLIC_APP_URL ||
    process.env.CLIENT_URL ||
    "http://localhost:5173"
  ).trim()

  return configured.replace(/\/+$/, "")
}

async function findComplaintByIdOrTicket(id, extraFields = "") {
  const query = Complaint.findOne({ complaintId: String(id).toUpperCase() })
  if (extraFields) query.select(extraFields)
  let complaint = await query

  if (!complaint && String(id).match(/^[0-9a-fA-F]{24}$/)) {
    const byIdQuery = Complaint.findById(id)
    if (extraFields) byIdQuery.select(extraFields)
    complaint = await byIdQuery
  }

  return complaint
}

/**
 * @desc    Generate or retrieve the active public sharing link for a complaint
 * @route   POST /api/complaints/:id/share
 * @access  Private (Complaint Owner only)
 */
export async function generateOrGetShareLink(req, res) {
  const { id } = req.params
  const regenerate = Boolean(req.body?.regenerate || req.query?.regenerate === "true")

  const complaint = await findComplaintByIdOrTicket(
    id,
    "+publicShareTokenHash +publicShareNonce"
  )

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: `No complaint found with ID "${id}"`
    })
  }

  const ownerId = complaint.user ? complaint.user.toString() : ""
  if (!req.user || ownerId !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied: Only the citizen who submitted this complaint can share it."
    })
  }

  let rawToken = ""

  if (
    !regenerate &&
    complaint.publicShareEnabled &&
    complaint.publicShareNonce &&
    complaint.publicShareTokenHash
  ) {
    const candidate = deriveShareToken(complaint._id.toString(), complaint.publicShareNonce)
    if (hashShareToken(candidate) === complaint.publicShareTokenHash) {
      rawToken = candidate
    }
  }

  if (!rawToken) {
    const nonce = crypto.randomBytes(24).toString("hex")
    rawToken = deriveShareToken(complaint._id.toString(), nonce)
    complaint.publicShareNonce = nonce
    complaint.publicShareTokenHash = hashShareToken(rawToken)
    complaint.publicShareEnabled = true
    complaint.publicShareCreatedAt = new Date()
    complaint.publicShareRevokedAt = null
    await complaint.save()
  }

  const baseUrl = resolvePublicBaseUrl(req)
  const shareUrl = `${baseUrl}/track/${rawToken}`

  return res.status(200).json({
    success: true,
    token: rawToken,
    shareUrl,
    complaintId: complaint.complaintId,
    title: complaint.title,
    publicShareEnabled: true,
    publicShareCreatedAt: complaint.publicShareCreatedAt
  })
}

/**
 * @desc    Revoke an active public sharing link for a complaint
 * @route   DELETE /api/complaints/:id/share
 * @access  Private (Complaint Owner only)
 */
export async function revokeShareLink(req, res) {
  const { id } = req.params

  const complaint = await findComplaintByIdOrTicket(
    id,
    "+publicShareTokenHash +publicShareNonce"
  )

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: `No complaint found with ID "${id}"`
    })
  }

  const ownerId = complaint.user ? complaint.user.toString() : ""
  if (!req.user || ownerId !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied: Only the complaint owner can revoke its sharing link."
    })
  }

  complaint.publicShareEnabled = false
  complaint.publicShareRevokedAt = new Date()
  complaint.publicShareNonce = ""
  complaint.publicShareTokenHash = undefined
  await complaint.save()

  return res.status(200).json({
    success: true,
    message: "Public tracking link revoked successfully.",
    publicShareEnabled: false
  })
}

/**
 * @desc    Retrieve publicly shared complaint ticket details without authentication
 * @route   GET /api/public/complaints/:token
 * @access  Public (Token-authenticated)
 */
export async function getPublicComplaintByToken(req, res) {
  const token = String(req.params?.token || "").trim()

  if (!/^[A-Za-z0-9_-]{20,128}$/.test(token)) {
    return res.status(404).json({
      success: false,
      message: "This tracking link is invalid, expired, or has been revoked."
    })
  }

  const tokenHash = hashShareToken(token)
  const complaint = await Complaint.findOne({
    publicShareTokenHash: tokenHash,
    publicShareEnabled: true
  })

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: "This tracking link is invalid, expired, or has been revoked."
    })
  }

  res.set("Cache-Control", "no-store")
  return res.status(200).json({
    success: true,
    complaint: complaint.toPublicTrackObject()
  })
}
