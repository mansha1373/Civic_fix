import Complaint from "../models/Complaint.js"
import User from "../models/User.js"
import Notification from "../models/Notification.js"

/**
 * @desc    Get aggregated overview & analytics statistics for Admin Dashboard
 * @route   GET /api/admin/stats
 * @access  Private (Admin only)
 */
export async function getAdminStats(req, res) {
  try {
    const now = new Date()
    const currentYear = now.getFullYear()
    const startOfYear = new Date(currentYear, 0, 1)
    const fourteenDaysAgo = new Date(now)
    fourteenDaysAgo.setDate(now.getDate() - 13)
    fourteenDaysAgo.setHours(0, 0, 0, 0)

    const [facetResult, totalCitizens, unreadNotifications] = await Promise.all([
      Complaint.aggregate([
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  total: { $sum: 1 },
                  submitted: {
                    $sum: {
                      $cond: [{ $in: ["$status", ["Submitted", "Pending"]] }, 1, 0]
                    }
                  },
                  underReview: {
                    $sum: { $cond: [{ $eq: ["$status", "Under Review"] }, 1, 0] }
                  },
                  inProgress: {
                    $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] }
                  },
                  resolved: {
                    $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
                  },
                  rejected: {
                    $sum: { $cond: [{ $eq: ["$status", "Rejected"] }, 1, 0] }
                  }
                }
              }
            ],
            categoryStats: [
              {
                $group: {
                  _id: { $ifNull: ["$category", "Other"] },
                  count: { $sum: 1 },
                  resolved: {
                    $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
                  }
                }
              },
              { $sort: { count: -1, _id: 1 } }
            ],
            departmentStats: [
              {
                $group: {
                  _id: { $ifNull: ["$department", "Municipal Corporation"] },
                  count: { $sum: 1 },
                  resolved: {
                    $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
                  }
                }
              },
              { $sort: { count: -1, _id: 1 } }
            ],
            monthlyCurrentYear: [
              { $match: { createdAt: { $gte: startOfYear } } },
              {
                $group: {
                  _id: { $month: "$createdAt" },
                  complaints: { $sum: 1 },
                  resolved: {
                    $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
                  }
                }
              },
              { $sort: { _id: 1 } }
            ],
            dailyRecent: [
              { $match: { createdAt: { $gte: fourteenDaysAgo } } },
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
                  },
                  complaints: { $sum: 1 },
                  resolved: {
                    $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] }
                  }
                }
              },
              { $sort: { _id: 1 } }
            ],
            resolutionTimes: [
              {
                $match: {
                  status: "Resolved",
                  createdAt: { $type: "date" },
                  updatedAt: { $type: "date" }
                }
              },
              {
                $project: {
                  category: { $ifNull: ["$category", "Other"] },
                  daysToResolve: {
                    $max: [
                      0,
                      {
                        $divide: [
                          { $subtract: ["$updatedAt", "$createdAt"] },
                          1000 * 60 * 60 * 24
                        ]
                      }
                    ]
                  }
                }
              },
              {
                $group: {
                  _id: "$category",
                  avgDays: { $avg: "$daysToResolve" },
                  resolvedCount: { $sum: 1 }
                }
              },
              { $sort: { resolvedCount: -1 } }
            ]
          }
        }
      ]),
      User.countDocuments({ role: "citizen" }),
      Notification.countDocuments({
        $or: [{ targetRole: "admin" }, { user: req.user._id }],
        read: false
      })
    ])

    const facets = facetResult[0] || {}
    const summary = (facets.summary && facets.summary[0]) || {
      total: 0,
      submitted: 0,
      underReview: 0,
      inProgress: 0,
      resolved: 0,
      rejected: 0
    }

    const total = summary.total || 0
    const submitted = summary.submitted || 0
    const underReview = summary.underReview || 0
    const inProgress = summary.inProgress || 0
    const resolved = summary.resolved || 0
    const rejected = summary.rejected || 0
    const unresolved = submitted + underReview + inProgress

    const resolutionRateNum = total > 0 ? (resolved / total) * 100 : 0
    const resolutionRate = `${resolutionRateNum.toFixed(1)}%`

    // Compute genuine weighted average resolution time (in days) across resolved complaints
    const resolutionTimes = facets.resolutionTimes || []
    let totalResolvedWithTime = 0
    let weightedDaysSum = 0
    resolutionTimes.forEach((item) => {
      totalResolvedWithTime += item.resolvedCount
      weightedDaysSum += item.avgDays * item.resolvedCount
    })
    const avgResolutionDays =
      totalResolvedWithTime > 0
        ? (weightedDaysSum / totalResolvedWithTime).toFixed(1)
        : null

    // Status distribution for Donut/Pie charts (preserving canonical CivicFix statuses)
    const statusDistribution = [
      { name: "Submitted", value: submitted, color: "#59343B" },
      { name: "Under Review", value: underReview, color: "#B45309" },
      { name: "In Progress", value: inProgress, color: "#FFD20A" },
      { name: "Resolved", value: resolved, color: "#236336" },
      { name: "Rejected", value: rejected, color: "#93272C" }
    ]

    // Monthly Analytics trend for current year (12 months)
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const monthlyAggregate = facets.monthlyCurrentYear || []
    const monthlyTrend = monthNames.map((name, idx) => {
      const match = monthlyAggregate.find((m) => m._id === idx + 1)
      const count = match ? match.complaints : 0
      const resCount = match ? match.resolved : 0
      return {
        month: name,
        year: currentYear,
        filed: count,
        complaints: count,
        resolved: resCount,
        pending: Math.max(0, count - resCount)
      }
    })

    // Daily Analytics trend for last 14 days
    const dailyAggregate = facets.dailyRecent || []
    const dailyTrend = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const isoDate = d.toISOString().split("T")[0]
      const label = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
      const match = dailyAggregate.find((item) => item._id === isoDate)
      const count = match ? match.complaints : 0
      const resCount = match ? match.resolved : 0
      dailyTrend.push({
        date: isoDate,
        month: label,
        label,
        filed: count,
        complaints: count,
        resolved: resCount,
        pending: Math.max(0, count - resCount)
      })
    }

    const categoryStats = (facets.categoryStats || []).map((c) => ({
      name: c._id || "Other",
      value: c.count,
      count: c.count,
      resolved: c.resolved,
      unresolved: Math.max(0, c.count - c.resolved)
    }))

    const departmentStats = (facets.departmentStats || []).map((d) => ({
      name: d._id || "Municipal Wing",
      count: d.count,
      resolved: d.resolved,
      pending: Math.max(0, d.count - d.resolved)
    }))

    const slaByCategory = resolutionTimes.map((item) => ({
      category: item._id || "Other",
      avgDays: Number(item.avgDays.toFixed(1)),
      resolvedCount: item.resolvedCount
    }))

    res.status(200).json({
      success: true,
      generatedAt: now.toISOString(),
      stats: {
        total,
        pending: submitted + underReview,
        submitted,
        underReview,
        inProgress,
        resolved,
        rejected,
        unresolved,
        totalCitizens,
        unreadNotifications,
        resolutionRate,
        avgResolutionDays
      },
      statusDistribution,
      categoryStats,
      departmentStats,
      monthlyTrend,
      dailyTrend,
      slaByCategory
    })
  } catch (error) {
    console.error("[Admin Stats Error]:", error)
    res.status(500).json({
      success: false,
      message: "Failed to generate administrator analytics statistics"
    })
  }
}

/**
 * @desc    Get all registered citizens with complaint activity metrics
 * @route   GET /api/admin/citizens
 * @access  Private (Admin only)
 */
export async function getAdminCitizens(req, res) {
  try {
    const citizens = await User.find({ role: "citizen" })
      .select("-password")
      .sort({ createdAt: -1 })

    // Compute complaint metrics for each citizen from live MongoDB collections
    const citizensWithMetrics = await Promise.all(
      citizens.map(async (c) => {
        const totalComplaints = await Complaint.countDocuments({ user: c._id })
        const resolvedComplaints = await Complaint.countDocuments({ user: c._id, status: "Resolved" })

        return {
          id: c._id.toString(),
          _id: c._id.toString(),
          name: c.name,
          email: c.email,
          phone: c.phone || "+91 98000 00000",
          address: c.address || c.sector || "Sector 17, Chandigarh",
          avatar: c.profileImage || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
          status: "Active",
          trustScore: 95,
          joinedDate: c.createdAt ? c.createdAt.toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
          totalComplaints,
          resolvedComplaints
        }
      })
    )

    res.status(200).json({
      success: true,
      count: citizensWithMetrics.length,
      citizens: citizensWithMetrics
    })
  } catch (error) {
    console.error("[Admin Citizens Error]:", error)
    res.status(500).json({
      success: false,
      message: "Failed to retrieve registered citizens"
    })
  }
}

/**
 * @desc    Get admin notification alerts from MongoDB
 * @route   GET /api/admin/notifications
 * @access  Private (Admin only)
 */
export async function getAdminNotifications(req, res) {
  try {
    const notifications = await Notification.find({
      $or: [{ targetRole: "admin" }, { user: req.user._id }]
    })
      .sort({ createdAt: -1 })
      .limit(60)

    const unreadCount = await Notification.countDocuments({
      $or: [{ targetRole: "admin" }, { user: req.user._id }],
      read: false
    })

    res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications: notifications.map((n) => n.toSafeObject())
    })
  } catch (error) {
    console.error("[Admin Notifications Error]:", error)
    res.status(500).json({
      success: false,
      message: "Failed to retrieve admin notifications"
    })
  }
}

/**
 * @desc    Mark an admin notification as read
 * @route   PATCH /api/admin/notifications/:id/read
 * @access  Private (Admin only)
 */
export async function markAdminNotificationRead(req, res) {
  try {
    const { id } = req.params
    const notification = await Notification.findByIdAndUpdate(
      id,
      { read: true },
      { new: true }
    )

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      })
    }

    res.status(200).json({
      success: true,
      notification: notification.toSafeObject()
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

/**
 * @desc    Mark all admin notifications as read
 * @route   PATCH /api/admin/notifications/read-all
 * @access  Private (Admin only)
 */
export async function markAllAdminNotificationsRead(req, res) {
  try {
    await Notification.updateMany(
      { $or: [{ targetRole: "admin" }, { user: req.user._id }], read: false },
      { $set: { read: true } }
    )

    res.status(200).json({
      success: true,
      message: "All admin notifications marked as read"
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

/**
 * @desc    Delete an admin notification
 * @route   DELETE /api/admin/notifications/:id
 * @access  Private (Admin only)
 */
export async function deleteAdminNotification(req, res) {
  try {
    const { id } = req.params
    await Notification.findByIdAndDelete(id)

    res.status(200).json({
      success: true,
      message: "Admin notification dismissed successfully"
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}
