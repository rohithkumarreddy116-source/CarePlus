const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../db");

const router = express.Router();

const tableReady = new Promise((resolve, reject) => {
    db.query(`
        CREATE TABLE IF NOT EXISTS staff_accounts (
            staff_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('doctor', 'receptionist') NOT NULL,
            specialty VARCHAR(100) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `, (error) => error ? reject(error) : resolve());
});

router.use((req, res, next) => {
    tableReady.then(() => next()).catch((error) => {
        console.error("Staff account table setup failed:", error);
        res.status(500).json({ success: false, message: "Staff accounts are temporarily unavailable." });
    });
});

router.get("/doctors", (req, res) => {
    db.query(
        "SELECT staff_id AS id, full_name AS name, specialty FROM staff_accounts WHERE role = 'doctor' ORDER BY full_name",
        (error, rows) => {
            if (error) {
                console.error("Doctor list query error:", error);
                return res.status(500).json({ success: false, message: "Unable to load doctors." });
            }
            res.json({ success: true, doctors: rows });
        }
    );
});

router.post("/register", async (req, res) => {
    const fullName = String(req.body.fullName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;
    const role = req.body.role;
    const specialty = String(req.body.specialty || "").trim();

    if (!fullName || !email || typeof password !== "string" || !["doctor", "receptionist"].includes(role)) {
        return res.status(400).json({ success: false, message: "Please provide your name, email, password, and account type." });
    }
    if (password.length < 8) {
        return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });
    }
    if (role === "doctor" && !specialty) {
        return res.status(400).json({ success: false, message: "Please select your medical specialty." });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        db.query(
            "INSERT INTO staff_accounts (full_name, email, password_hash, role, specialty) VALUES (?, ?, ?, ?, ?)",
            [fullName, email, passwordHash, role, role === "doctor" ? specialty : null],
            (error, result) => {
                if (error) {
                    if (error.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({ success: false, message: "An account already uses this email." });
                    }
                    console.error("Staff registration error:", error);
                    return res.status(500).json({ success: false, message: "Account creation failed." });
                }
                res.status(201).json({ success: true, message: "Staff account created.", staffId: result.insertId });
            }
        );
    } catch (error) {
        console.error("Staff password hashing error:", error);
        res.status(500).json({ success: false, message: "Account creation failed." });
    }
});

router.post("/login", (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;
    const role = req.body.role;

    if (!email || typeof password !== "string" || !password || !["doctor", "receptionist"].includes(role)) {
        return res.status(400).json({ success: false, message: "Email, password, and account type are required." });
    }

    db.query(
        "SELECT staff_id, full_name, email, password_hash, role, specialty FROM staff_accounts WHERE email = ? AND role = ? LIMIT 1",
        [email, role],
        async (error, rows) => {
            if (error) {
                console.error("Staff login lookup error:", error);
                return res.status(500).json({ success: false, message: "Login failed. Please try again." });
            }
            if (!rows.length) {
                return res.status(401).json({ success: false, message: "Invalid email or password." });
            }

            try {
                const staff = rows[0];
                if (!(await bcrypt.compare(password, staff.password_hash))) {
                    return res.status(401).json({ success: false, message: "Invalid email or password." });
                }
                res.json({
                    success: true,
                    staff: {
                        id: staff.staff_id,
                        name: staff.full_name,
                        email: staff.email,
                        role: staff.role,
                        specialty: staff.specialty,
                        doctorName: staff.role === "doctor" ? staff.full_name : null
                    }
                });
            } catch (compareError) {
                console.error("Staff password verification error:", compareError);
                res.status(500).json({ success: false, message: "Login failed. Please try again." });
            }
        }
    );
});

module.exports = router;
