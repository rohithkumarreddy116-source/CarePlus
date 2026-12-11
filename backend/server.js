
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import MySQL database connection
const db = require("./db");
const patientRoutes = require("./routes/patient");
const staffRoutes = require("./routes/staff");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/patients", patientRoutes);
app.use("/api/staff", staffRoutes);

// Test API
app.get("/", (req, res) => {
    res.send("Welcome to CarePlus Backend!");
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "CarePlus Backend is running!"
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`CarePlus server running on port ${PORT}`);
});
