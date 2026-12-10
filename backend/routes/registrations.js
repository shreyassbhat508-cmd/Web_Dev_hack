const express = require("express");
const supabase = require("../config/supabase");

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parsePositiveInt(value) {
    if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) {
        return null;
    }

    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        return null;
    }

    return parsed;
}

// --------------------------------------------------
// 1. REGISTER FOR AN EVENT
// POST /api/registrations
// --------------------------------------------------

router.post("/", async (req, res) => {
    try {
        const rawEventId = req.body.p_event_id ?? req.body.event_id;
        const rawName = req.body.p_name ?? req.body.student_name ?? req.body.name;
        const rawStudentId = req.body.p_student_id ?? req.body.student_id;
        const rawEmail = req.body.p_email ?? req.body.email;

        const eventId = parsePositiveInt(rawEventId);
        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: "Valid event ID is required."
            });
        }

        if (typeof rawName !== "string" || !rawName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Student name is required."
            });
        }

        if (typeof rawStudentId !== "string" || !rawStudentId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Student ID is required."
            });
        }

        if (typeof rawEmail !== "string" || !EMAIL_REGEX.test(rawEmail.trim())) {
            return res.status(400).json({
                success: false,
                message: "Valid email is required."
            });
        }

        const { error } = await supabase.rpc("register_for_event", {
            p_event_id: eventId,
            p_name: rawName.trim(),
            p_student_id: rawStudentId.trim(),
            p_email: rawEmail.trim()
        });

        if (error) {
            const msg = error.message || "";

            if (msg.includes("Event not found")) {
                return res.status(404).json({
                    success: false,
                    message: "Event not found."
                });
            }

            if (msg.includes("Registration is closed")) {
                return res.status(400).json({
                    success: false,
                    message: "Registration is closed."
                });
            }

            if (msg.includes("Event is full")) {
                return res.status(409).json({
                    success: false,
                    message: "Event is full."
                });
            }

            if (msg.includes("You have already registered for this event")) {
                return res.status(409).json({
                    success: false,
                    message: "You have already registered for this event."
                });
            }

            if (error.code === "23514") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid registration details."
                });
            }

            throw error;
        }

        return res.status(201).json({
            success: true,
            message: "Registered for event successfully."
        });
    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete registration."
        });
    }
});

// --------------------------------------------------
// 2. GET STUDENT'S OWN REGISTRATIONS
// POST /api/registrations/mine
// --------------------------------------------------

router.post("/mine", async (req, res) => {
    try {
        const rawStudentId = req.body.p_student_id ?? req.body.student_id;
        const rawEmail = req.body.p_email ?? req.body.email;

        if (typeof rawStudentId !== "string" || !rawStudentId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Student ID is required."
            });
        }

        if (typeof rawEmail !== "string" || !EMAIL_REGEX.test(rawEmail.trim())) {
            return res.status(400).json({
                success: false,
                message: "Valid email is required."
            });
        }

        const { data: registrations, error } = await supabase.rpc("my_registrations", {
            p_student_id: rawStudentId.trim(),
            p_email: rawEmail.trim()
        });

        if (error) {
            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "Registrations fetched successfully.",
            count: registrations.length,
            registrations
        });
    } catch (error) {
        console.error("Fetch my registrations error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch registrations."
        });
    }
});

module.exports = router;

