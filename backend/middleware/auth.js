const supabase = require("../config/supabase");
const { createUserClient } = require("../config/supabase");

/**
 * Express middleware that verifies a Supabase Bearer token and ensures
 * the authenticated user is registered in public.organizers.
 */
async function requireOrganizer(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });
        }

        const token = authHeader.slice(7).trim();

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });
        }

        const { data: userData, error: authError } = await supabase.auth.getUser(token);

        if (authError || !userData?.user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired login session."
            });
        }

        const userClient = createUserClient(token);

        const { data: isOrganizer, error: rpcError } = await userClient.rpc("is_organizer");

        if (rpcError) {
            console.error("is_organizer RPC error:", rpcError);
            return res.status(500).json({
                success: false,
                message: "Unable to verify organizer permissions."
            });
        }

        if (isOrganizer !== true) {
            return res.status(403).json({
                success: false,
                message: "Only organizers can manage events."
            });
        }

        req.user = userData.user;
        req.userClient = userClient;

        next();
    } catch (error) {
        console.error("Organizer authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed."
        });
    }
}

module.exports = { requireOrganizer };

