const express = require("express");
const supabase = require("../config/supabase");
const { createUserClient } = require("../config/supabase");
const { requireOrganizer } = require("../middleware/auth");

const router = express.Router();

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
// ORGANIZER LOGIN
// POST /api/organizer/login
// --------------------------------------------------

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password
        });

        if (error || !data?.session?.access_token) {
            return res.status(401).json({
                success: false,
                message: error?.message || "Invalid email or password."
            });
        }

        const userClient = createUserClient(data.session.access_token);
        const { data: isOrganizer, error: rpcError } = await userClient.rpc("is_organizer");

        if (rpcError) {
            console.error("is_organizer check error:", rpcError);
            return res.status(500).json({
                success: false,
                message: "Unable to verify organizer permissions."
            });
        }

        if (isOrganizer !== true) {
            return res.status(403).json({
                success: false,
                message: "Account is not authorized as an organizer."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            access_token: data.session.access_token,
            user: data.user
        });
    } catch (error) {
        console.error("Organizer login error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to log in."
        });
    }
});

// --------------------------------------------------
// EVENT ATTENDEES (ORGANIZER ONLY)
// GET /api/organizer/events/:id/attendees
// --------------------------------------------------

router.get("/events/:id/attendees", requireOrganizer, async (req, res) => {
    try {
        const eventId = parsePositiveInt(req.params.id);

        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const { data: event, error: eventError } = await req.userClient
            .from("events")
            .select("id, title, capacity")
            .eq("id", eventId)
            .maybeSingle();

        if (eventError) {
            throw eventError;
        }

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        const { data: attendees, error } = await req.userClient
            .from("registrations")
            .select("student_name, student_id, email, created_at")
            .eq("event_id", eventId)
            .order("created_at", { ascending: true });

        if (error) {
            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "Attendees fetched successfully.",
            event,
            count: attendees.length,
            attendees
        });
    } catch (error) {
        console.error("Fetch attendees error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendees."
        });
    }
});

module.exports = router;

