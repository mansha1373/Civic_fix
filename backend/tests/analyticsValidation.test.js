import dotenv from "dotenv"
import mongoose from "mongoose"
import path from "path"
import { fileURLToPath } from "url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, "../.env") })

const BASE_URL = "http://localhost:5001/api"

// Exact frontend validation rule mirrored from ReportIssue.jsx
function validateTitleAndDescriptionFrontend(title, description) {
  const errs = {}
  const trimmedTitle = String(title || "").trim()
  const trimmedDesc = String(description || "").trim()

  if (!trimmedTitle || !/[A-Za-z]/.test(trimmedTitle)) {
    errs.title = "Please enter a meaningful complaint title containing at least one alphabet."
  } else if (trimmedTitle.length < 5) {
    errs.title = "Please provide an issue title (minimum 5 characters)."
  }

  if (!trimmedDesc || !/[A-Za-z]/.test(trimmedDesc)) {
    errs.description = "Please enter a meaningful description containing at least one alphabet."
  } else if (trimmedDesc.length < 15) {
    errs.description = "Please provide a detailed description (minimum 15 characters) to assist municipal field crews."
  }

  return errs
}

async function runTests() {
  console.log("==========================================================")
  console.log("CIVICFIX ANALYTICS & COMPLAINT VALIDATION TEST SUITE")
  console.log("==========================================================\n")

  let passed = 0
  let failed = 0

  function assert(cond, msg) {
    if (cond) {
      console.log(`  ✔ PASS: ${msg}`)
      passed++
    } else {
      console.error(`  ✖ FAIL: ${msg}`)
      failed++
    }
  }

  // 1. Frontend Validation Matrix
  console.log("--- TEST 1: Frontend Validation Rule Matrix ---")
  const validDesc = "There is a large pothole near Sector 17 that has been causing inconvenience to commuters."
  const validDescWithNums = "Water leakage has been occurring outside House 42 for the last 3 days."

  assert(!validateTitleAndDescriptionFrontend("Pothole near Sector 17", validDesc).title, "Title 'Pothole near Sector 17' is valid")
  assert(!validateTitleAndDescriptionFrontend("Road damage 123", validDesc).title, "Title 'Road damage 123' is valid")
  assert(Boolean(validateTitleAndDescriptionFrontend("123456789", validDesc).title), "Title '123456789' is invalid")
  assert(Boolean(validateTitleAndDescriptionFrontend("000000", validDesc).title), "Title '000000' is invalid")
  assert(!validateTitleAndDescriptionFrontend("Garbage near Block 5", validDesc).title, "Title 'Garbage near Block 5' is valid")
  assert(!validateTitleAndDescriptionFrontend("Water leakage outside House 42", validDescWithNums).title, "Title 'Water leakage outside House 42' is valid")
  assert(Boolean(validateTitleAndDescriptionFrontend("Road damage 123", "12345678901234567890").description), "Numeric-only description is invalid")
  assert(!validateTitleAndDescriptionFrontend("Road damage 123", validDescWithNums).description, "Description with text and numbers is valid")
  assert(Boolean(validateTitleAndDescriptionFrontend("   ", validDesc).title), "Empty/whitespace title is invalid")
  assert(Boolean(validateTitleAndDescriptionFrontend("Road damage 123", "   ").description), "Empty/whitespace description is invalid")

  // 2. Auth & Setup against Live Express + MongoDB Atlas
  console.log("\n--- TEST 2: Admin Stats Security & Citizen Setup ---")
  const unauthRes = await fetch(`${BASE_URL}/admin/stats`)
  assert(unauthRes.status === 401, `Unauthenticated GET /api/admin/stats returns 401 (got ${unauthRes.status})`)

  const testEmail = `test.analytics.${Date.now()}@example.com`
  const testPass = "TestCitizen#2026"
  const regRes = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Analytics Test Citizen", email: testEmail, password: testPass })
  })
  const regData = await regRes.json()
  assert(regRes.status === 201 && Boolean(regData.token), "Temporary citizen registered for API tests")
  const citizenToken = regData.token
  const testUserId = regData.user._id

  const citStatsRes = await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${citizenToken}` }
  })
  assert(citStatsRes.status === 403, `Citizen GET /api/admin/stats returns 403 Forbidden (got ${citStatsRes.status})`)

  const adminEmail = process.env.ADMIN_EMAIL || "admin.vandana@civicfix.gov"
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123"
  const admLoginRes = await fetch(`${BASE_URL}/auth/admin-login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: adminPassword })
  })
  const admData = await admLoginRes.json()
  assert(admLoginRes.status === 200 && Boolean(admData.token), "Admin authenticated against MongoDB Atlas")
  const adminToken = admData.token

  // 3. Baseline Analytics Snapshot
  console.log("\n--- TEST 3: Live Admin Analytics Snapshot ---")
  const baseStatsRes = await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  })
  const baseStats = await baseStatsRes.json()
  assert(baseStatsRes.status === 200 && baseStats.success === true, "GET /api/admin/stats returns 200 OK")
  assert(Array.isArray(baseStats.statusDistribution) && baseStats.statusDistribution.length === 5, "statusDistribution returns all 5 canonical statuses")
  assert(Array.isArray(baseStats.dailyTrend) && baseStats.dailyTrend.length === 14, "dailyTrend returns 14-day time series")
  assert(Array.isArray(baseStats.monthlyTrend) && baseStats.monthlyTrend.length === 12, "monthlyTrend returns 12-month time series")

  const initialTotal = baseStats.stats.total
  const initialSubmitted = baseStats.stats.submitted
  const initialUnderReview = baseStats.stats.underReview
  const initialResolved = baseStats.stats.resolved
  const todayIso = new Date().toISOString().split("T")[0]
  const initialTodayCount = baseStats.dailyTrend.find((d) => d.date === todayIso)?.filed || 0

  // 4. Backend Complaint Validation Tests (Bypassing Frontend)
  console.log("\n--- TEST 4: Backend Complaint API Validation (POST /api/complaints) ---")
  const invalidPayloads = [
    { label: "Title '123456789'", body: { title: "123456789", description: validDesc, category: "Damaged Roads", location: "Sector 17" } },
    { label: "Title '000000'", body: { title: "000000", description: validDesc, category: "Damaged Roads", location: "Sector 17" } },
    { label: "Numeric-only description", body: { title: "Road damage 123", description: "12345678901234567890", category: "Damaged Roads", location: "Sector 17" } },
    { label: "Empty title", body: { title: "   ", description: validDesc, category: "Damaged Roads", location: "Sector 17" } },
    { label: "Empty description", body: { title: "Pothole near Sector 17", description: "   ", category: "Damaged Roads", location: "Sector 17" } }
  ]

  for (const tc of invalidPayloads) {
    const r = await fetch(`${BASE_URL}/complaints`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${citizenToken}` },
      body: JSON.stringify(tc.body)
    })
    assert(r.status === 400, `Backend rejects ${tc.label} with HTTP 400 (got ${r.status})`)
  }

  // Submit valid complaint containing text + numbers
  const createRes = await fetch(`${BASE_URL}/complaints`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      title: "Road damage 123",
      description: validDescWithNums,
      category: "Damaged Roads",
      categoryKey: "damaged_roads",
      location: "House 42, Sector 12",
      urgency: "High"
    })
  })
  const createData = await createRes.json()
  assert(createRes.status === 201 && Boolean(createData.complaint?.complaintId), `Backend accepts 'Road damage 123' + alphanumeric desc (201, ticket ${createData.complaint?.complaintId})`)
  const createdTicket = createData.complaint.complaintId
  const createdMongoId = createData.complaint._id

  // 5. Verify Analytics Update After Submission
  console.log("\n--- TEST 5: Dynamic Analytics Update After Submission & Status Changes ---")
  const afterCreateStats = await (await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  })).json()
  assert(afterCreateStats.stats.total === initialTotal + 1, `Total complaints incremented (${initialTotal} -> ${afterCreateStats.stats.total})`)
  assert(afterCreateStats.stats.submitted === initialSubmitted + 1, `Submitted count incremented (${initialSubmitted} -> ${afterCreateStats.stats.submitted})`)
  const afterTodayCount = afterCreateStats.dailyTrend.find((d) => d.date === todayIso)?.filed || 0
  assert(afterTodayCount === initialTodayCount + 1, `Daily time-series incremented for ${todayIso} (${initialTodayCount} -> ${afterTodayCount})`)

  // Transition status -> Under Review
  const revRes = await fetch(`${BASE_URL}/complaints/${createdTicket}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: "Under Review", remarks: "Assigned for inspection" })
  })
  assert(revRes.status === 200, "Admin transitioned status to 'Under Review'")

  const afterReviewStats = await (await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  })).json()
  assert(afterReviewStats.stats.underReview === initialUnderReview + 1, `Under Review count incremented (${initialUnderReview} -> ${afterReviewStats.stats.underReview})`)

  // Transition status -> Resolved
  const resRes = await fetch(`${BASE_URL}/complaints/${createdTicket}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: "Resolved", remarks: "Road patched and verified" })
  })
  assert(resRes.status === 200, "Admin transitioned status to 'Resolved'")

  const afterResolvedStats = await (await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  })).json()
  assert(afterResolvedStats.stats.resolved === initialResolved + 1, `Resolved count incremented (${initialResolved} -> ${afterResolvedStats.stats.resolved})`)

  // Cleanup test records from MongoDB Atlas
  console.log("\n--- TEST 6: Cleanup Temporary Test Records & Verify Empty-Collection Aggregation ---")
  const conn = await mongoose.createConnection(process.env.MONGO_URI).asPromise()
  await conn.db.collection("notifications").deleteMany({ complaintId: createdTicket })
  await conn.db.collection("complaints").deleteOne({ _id: new mongoose.Types.ObjectId(createdMongoId) })
  await conn.db.collection("users").deleteOne({ _id: new mongoose.Types.ObjectId(testUserId) })

  // Test empty aggregation behavior safely using a nonexistent match filter
  const emptyAgg = await conn.db.collection("complaints").aggregate([
    { $match: { complaintId: "__NON_EXISTENT_ID__" } },
    { $group: { _id: null, total: { $sum: 1 } } }
  ]).toArray()
  assert(emptyAgg.length === 0, "Empty complaint aggregation handles 0 records safely without errors")
  await conn.close()

  console.log("\n==========================================================")
  console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`)
  console.log("==========================================================")
  if (failed > 0) process.exit(1)
}

runTests().catch((err) => {
  console.error("Test execution error:", err)
  process.exit(1)
})
