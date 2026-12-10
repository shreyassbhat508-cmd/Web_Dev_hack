const express = require("express");
const supabase = require("../config/supabase");
const { createUserClient } = require("../config/supabase");

const router = express.Router();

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

module.exports = router;

