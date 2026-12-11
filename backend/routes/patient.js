
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../db");

const router = express.Router();

// Patient Registration API
router.post("/register", async (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            dob,
            gender,
            password,
            address
        } = req.body;

        // Validate required fields
        if (
            !fullName || !email || !phone ||
            !dob || !gender || !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        // Hash password before storing
        const passwordHash = await bcrypt.hash(password, 12);

        const sql = `
            INSERT INTO patients
            (full_name, email, phone, password_hash,
             date_of_birth, gender, address)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            fullName.trim(),
            email.trim().toLowerCase(),
            phone.trim(),
            passwordHash,
            dob,
            gender,
            address || null
        ];

        db.query(sql, values, (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        success: false,
                        message: "This email is already registered."
                    });
                }

                console.error("Registration error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Registration failed."
                });
            }

            res.status(201).json({
                success: true,
                message: "Patient registered successfully!",
                patientId: result.insertId
            });
        });

    } catch (error) {
        console.error("Server error:", error);

        res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
});

// Patient login
router.post("/login", (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;

    if (!email || typeof password !== "string" || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required."
        });
    }

    const sql = `
        SELECT patient_id, full_name, email, password_hash
        FROM patients
        WHERE email = ?
        LIMIT 1
    `;

    db.query(sql, [email], async (err, rows) => {
        if (err) {
            console.error("Login lookup error:", err);
            return res.status(500).json({
                success: false,
                message: "Login failed. Please try again."
            });
        }

        if (!rows.length) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        try {
            const patient = rows[0];
            const passwordMatches = await bcrypt.compare(password, patient.password_hash);

            if (!passwordMatches) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password."
                });
            }

            return res.json({
                success: true,
                patient: {
                    id: patient.patient_id,
                    name: patient.full_name,
                    email: patient.email
                }
            });
        } catch (error) {
            console.error("Login password check error:", error);
            return res.status(500).json({
                success: false,
                message: "Login failed. Please try again."
            });
        }
    });
});

module.exports = router;
