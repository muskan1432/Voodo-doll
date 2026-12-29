const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Salary = require("../models/Salary");

const router = express.Router();

function requireLoginApi(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: "Please sign in to continue." });
  next();
}

function requireAdminApi(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: "Please sign in to continue." });
  if (req.session.user.role !== "admin") return res.status(403).json({ message: "Access denied." });
  next();
}

const safeUser = (user) => ({
  id: String(user._id),
  name: user.name,
  role: user.role,
  employeeId: user.employeeId,
});

// Authentication: uses the same User model, bcrypt hashes and Express session as the EJS application.
router.get("/auth/me", (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not authenticated" });
  res.json({ user: req.session.user });
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    req.session.user = safeUser(user);
    res.json({ user: req.session.user, redirectTo: user.role === "admin" ? "/admin/dashboard" : "/employee/dashboard" });
  } catch (error) {
    console.error("API login error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

router.post("/auth/signup", async (req, res) => {
  try {
    const { employeeId, name, email, password } = req.body;
    const cleanEmployeeId = String(employeeId || "").trim().toUpperCase();
    if (!cleanEmployeeId || !name || !email || !password) return res.status(400).json({ message: "All fields are required." });
    if (await User.findOne({ email })) return res.status(409).json({ message: "Email already registered" });
    if (await User.findOne({ employeeId: cleanEmployeeId })) return res.status(409).json({ message: "Employee ID already registered" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ employeeId: cleanEmployeeId, name, email, password: hashedPassword, role: "employee" });
    req.session.user = safeUser(user);
    res.status(201).json({ user: req.session.user, redirectTo: "/employee/dashboard" });
  } catch (error) {
    console.error("API signup error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) return res.status(500).json({ message: "Unable to log out" });
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

// Employee endpoints.
router.use("/employee", requireLoginApi);

router.get("/employee/dashboard", async (req, res) => {
  try {
    const employee = await User.findById(req.session.user.id).select("-password");
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    res.json({ employee });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.get("/employee/profile", async (req, res) => {
  try {
    const employee = await User.findById(req.session.user.id).select("-password");
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    res.json({ employee });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

fs.mkdirSync(path.join(__dirname, "../public/uploads"), { recursive: true });
const profileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(__dirname, "../public/uploads")),
  filename: (req, file, cb) => cb(null, `${req.session.user.id}-${Date.now()}${path.extname(file.originalname)}`),
});
const profileUpload = multer({
  storage: profileStorage,
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPG, PNG and WebP images are allowed."));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.put("/employee/profile", profileUpload.single("profilePicture"), async (req, res) => {
  try {
    const updateData = { phone: req.body.phone, address: req.body.address };
    if (req.file) updateData.profilePicture = `/uploads/${req.file.filename}`;
    await User.findByIdAndUpdate(req.session.user.id, updateData, { runValidators: true });
    const employee = await User.findById(req.session.user.id).select("-password");
    res.json({ employee, message: "Profile updated successfully." });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to update profile" }); }
});

router.get("/employee/attendance", async (req, res) => {
  try {
    const records = await Attendance.find({ employee: req.session.user.id }).sort({ date: -1 });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayRecord = await Attendance.findOne({ employee: req.session.user.id, date: today });
    res.json({ records, todayRecord });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.post("/employee/attendance/check-in", async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let record = await Attendance.findOne({ employee: req.session.user.id, date: today });
    if (record && record.checkIn) return res.json({ record, message: "Already checked in." });
    if (record) { record.checkIn = new Date(); record.status = "Present"; await record.save(); }
    else record = await Attendance.create({ employee: req.session.user.id, date: today, checkIn: new Date(), status: "Present" });
    res.json({ record });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to check in" }); }
});

router.post("/employee/attendance/check-out", async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const record = await Attendance.findOne({ employee: req.session.user.id, date: today });
    if (!record || !record.checkIn) return res.status(400).json({ message: "You must check in first." });
    if (record.checkOut) return res.json({ record, message: "Already checked out." });
    record.checkOut = new Date(); await record.save();
    res.json({ record });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to check out" }); }
});

router.get("/employee/leave", async (req, res) => {
  try {
    const leaves = await Leave.find({ employee: req.session.user.id }).sort({ createdAt: -1 });
    res.json({ leaves });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.post("/employee/leave/apply", async (req, res) => {
  try {
    const { type, startDate, endDate, reason } = req.body;
    if (new Date(endDate) < new Date(startDate)) return res.status(400).json({ message: "End date cannot be before start date." });
    const leave = await Leave.create({ employee: req.session.user.id, type, startDate, endDate, reason });
    res.status(201).json({ leave, message: "Leave request submitted." });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to submit leave request" }); }
});

router.get("/employee/payroll", async (req, res) => {
  try {
    const salaries = await Salary.find({ employee: req.session.user.id }).sort({ createdAt: -1 });
    res.json({ salaries, latestSalary: salaries[0] || null });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

// Admin endpoints.
router.use("/admin", requireAdminApi);

router.get("/admin/dashboard", async (_req, res) => {
  try {
    const employeeCount = await User.countDocuments({ role: "employee" });
    const pendingLeaves = await Leave.countDocuments({ status: "Pending" });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayAttendance = await Attendance.countDocuments({ date: today, status: "Present" });
    const employees = await User.find({ role: "employee" }).select("-password").sort({ createdAt: -1 }).limit(5);
    res.json({ employeeCount, pendingLeaves, todayAttendance, employees });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.get("/admin/employees", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const query = { role: "employee" };
    if (search) query.$or = ["name", "email", "employeeId"].map((field) => ({ [field]: { $regex: search, $options: "i" } }));
    const employees = await User.find(query).select("-password").sort({ createdAt: -1 });
    res.json({ employees, search });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.get("/admin/employees/:id", async (req, res) => {
  try {
    const employee = await User.findById(req.params.id).select("-password");
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    const attendance = await Attendance.find({ employee: employee._id }).sort({ date: -1 }).limit(10);
    const leaves = await Leave.find({ employee: employee._id }).sort({ createdAt: -1 }).limit(10);
    res.json({ employee, attendance, leaves });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.put("/admin/employees/:id", async (req, res) => {
  try {
    const { name, phone, address, department, jobTitle, salary } = req.body;
    const employee = await User.findByIdAndUpdate(req.params.id, { name, phone, address, department, jobTitle, salary: Number(salary) || 0 }, { new: true, runValidators: true }).select("-password");
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    res.json({ employee, message: "Employee updated successfully." });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to update employee" }); }
});

router.get("/admin/attendance", async (_req, res) => {
  try {
    const attendance = await Attendance.find().populate("employee", "name employeeId department").sort({ date: -1 });
    res.json({ attendance });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.get("/admin/leaves", async (_req, res) => {
  try {
    const leaves = await Leave.find().populate("employee", "name employeeId department").sort({ createdAt: -1 });
    res.json({ leaves });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.post("/admin/leaves/:id/:decision", async (req, res) => {
  try {
    const status = req.params.decision === "approve" ? "Approved" : req.params.decision === "reject" ? "Rejected" : null;
    if (!status) return res.status(404).json({ message: "Unknown action" });
    const leave = await Leave.findByIdAndUpdate(req.params.id, { status, adminComment: req.body.adminComment || "" }, { new: true }).populate("employee", "name employeeId department");
    if (!leave) return res.status(404).json({ message: "Leave request not found" });
    res.json({ leave, message: `Leave ${status.toLowerCase()}.` });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to update leave request" }); }
});

router.get("/admin/admins", async (_req, res) => {
  try {
    const admins = await User.find({ role: "admin" }).select("-password").sort({ createdAt: -1 });
    res.json({ admins });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.post("/admin/admins", async (req, res) => {
  try {
    const { name, email, password, department, jobTitle } = req.body;
    if (await User.findOne({ email })) return res.status(409).json({ message: "An account with this email already exists." });
    if (!password || password.length < 6) return res.status(400).json({ message: "Password must contain at least 6 characters." });
    const hashedPassword = await bcrypt.hash(password, 10);
    const adminCount = await User.countDocuments({ role: "admin" });
    const employeeId = `ADMIN${String(adminCount + 1).padStart(3, "0")}`;
    const admin = await User.create({ employeeId, name, email, password: hashedPassword, role: "admin", department: department || "Administration", jobTitle: jobTitle || "HR Administrator" });
    res.status(201).json({ admin: safeUser(admin), message: "Administrator created successfully." });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to create administrator" }); }
});

router.get("/admin/payroll", async (_req, res) => {
  try {
    const employees = await User.find({ role: "employee" }).select("-password").sort({ name: 1 });
    const salaries = await Salary.find().populate("employee", "name employeeId department").sort({ createdAt: -1 });
    res.json({ employees, salaries });
  } catch (error) { console.error(error); res.status(500).json({ message: "Server error" }); }
});

router.post("/admin/payroll", async (req, res) => {
  try {
    const { employee, month, basicSalary, allowances, deductions } = req.body;
    const basic = Number(basicSalary) || 0;
    const allowanceAmount = Number(allowances) || 0;
    const deductionAmount = Number(deductions) || 0;
    const salary = await Salary.create({ employee, month, basicSalary: basic, allowances: allowanceAmount, deductions: deductionAmount, netSalary: basic + allowanceAmount - deductionAmount, status: "Processed" });
    const populatedSalary = await salary.populate("employee", "name employeeId department");
    res.status(201).json({ salary: populatedSalary, message: "Payroll processed successfully." });
  } catch (error) { console.error(error); res.status(500).json({ message: "Unable to create payroll" }); }
});

module.exports = router;
