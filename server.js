require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const session = require("express-session");
const authRoutes = require("./routes/auth");
const employeeRoutes = require("./routes/employee");
const attendanceRoutes = require("./routes/attendance");
const leaveRoutes = require("./routes/leave");
const adminRoutes = require("./routes/admin");
const payrollRoutes = require("./routes/payroll");
const chatRoutes = require("./routes/chat");
const apiRoutes = require("./routes/api");

const app = express();

app.set("view engine", "ejs");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
);

// React API routes share the existing Express session and MongoDB models.
app.use("/api", apiRoutes);
app.use("/api/chat", chatRoutes);

// Set USE_REACT=true after building client/ to serve the React application.
// Leave it unset to keep the original EJS application available as a fallback.
const clientDist = path.join(__dirname, "client", "dist");
if (process.env.USE_REACT === "true" && fs.existsSync(path.join(clientDist, "index.html"))) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api")) {
      return res.sendFile(path.join(clientDist, "index.html"));
    }
    next();
  });
}
app.use("/", authRoutes);
app.use("/employee", employeeRoutes);
app.use("/employee/attendance", attendanceRoutes);
app.use("/employee/leave", leaveRoutes);
app.use("/admin", adminRoutes);
app.use("/employee/payroll", payrollRoutes);
app.use("/payroll", payrollRoutes);
app.get("/", (req, res) => {
  res.redirect("/login");
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");

    app.listen(process.env.PORT || 3000, () => {
      console.log(
        `Server running on http://localhost:${process.env.PORT || 3000}`
      );
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
  });