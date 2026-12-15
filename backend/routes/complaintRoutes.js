import express from "express"
import { body } from "express-validator"
import {
  createComplaint,
  getComplaints,
  getMyComplaints,
  getComplaintStats,
  getComplaintById,
  updateComplaintStatus,
  upvoteComplaint,
  uploadComplaintImage
} from "../controllers/complaintController.js"
import {
  generateOrGetShareLink,
  revokeShareLink
} from "../controllers/publicShareController.js"
import { protect, optionalAuth } from "../middleware/authMiddleware.js"
import { uploadPhotos, uploadSingleImage } from "../middleware/uploadMiddleware.js"

const router = express.Router()

// Validation rules for submitting a complaint
const createComplaintValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Please enter a meaningful complaint title containing at least one alphabet.")
    .matches(/[A-Za-z]/)
    .withMessage("Please enter a meaningful complaint title containing at least one alphabet.")
    .isLength({ min: 5, max: 150 })
    .withMessage("Title must be between 5 and 150 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Please enter a meaningful description containing at least one alphabet.")
    .matches(/[A-Za-z]/)
    .withMessage("Please enter a meaningful description containing at least one alphabet.")
    .isLength({ min: 15, max: 2000 })
    .withMessage("Description must be between 15 and 2000 characters"),
  body("category")
    .trim()
    .notEmpty()
    .withMessage("Please select an issue category"),
  body("location")
    .trim()
    .notEmpty()
    .withMessage("Please provide the issue location or landmark")
    .isLength({ min: 3 })
    .withMessage("Location must be at least 3 characters")
]

// Routes
router.post("/", protect, uploadPhotos, createComplaintValidation, createComplaint)
router.post("/upload-image", protect, uploadSingleImage, uploadComplaintImage)
router.get("/", optionalAuth, getComplaints)
router.get("/my", protect, getMyComplaints)
router.get("/stats", protect, getComplaintStats)
router.get("/:id", optionalAuth, getComplaintById)
router.patch("/:id/status", protect, updateComplaintStatus)
router.post("/:id/upvote", protect, upvoteComplaint)
router.post("/:id/share", protect, generateOrGetShareLink)
router.delete("/:id/share", protect, revokeShareLink)

export default router
