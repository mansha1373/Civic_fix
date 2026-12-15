import express from "express"
import rateLimit from "express-rate-limit"
import { getPublicComplaintByToken } from "../controllers/publicShareController.js"

const router = express.Router()

const publicTrackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 90,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many tracking requests from this IP. Please try again shortly."
  }
})

// Anonymous read-only public complaint tracking route (no login required)
router.get("/complaints/:token", publicTrackLimiter, getPublicComplaintByToken)

export default router
