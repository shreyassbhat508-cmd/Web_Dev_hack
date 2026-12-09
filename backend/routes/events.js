
const express = require("express");
const { createClient } = require("@supabase/supabase-js");
const supabase = require("../config/supabase");

const router = express.Router();

// --------------------------------------------------
// AUTHENTICATION: Verify organizer
// --------------------------------------------------

async function requireOrganizer(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });
        }

        const token = authHeader.split(" ")[1];

        // Create a Supabase client using the logged-in user's token.
        const userClient = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_ANON_KEY,
            {
                global: {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                },
                auth: {
                    persistSession: false,
                    autoRefreshToken: false
                }
            }
        );

        // Verify the token with Supabase Auth.
        const { data: userData, error: authError } =
            await userClient.auth.getUser(token);

        if (authError || !userData.user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired login session."
            });
        }

        // Check the user's role in the profiles table.
        const { data: profile, error: profileError } =
            await userClient
                .from("profiles")
                .select("id, role")
                .eq("id", userData.user.id)
                .single();

        if (profileError || !profile) {
            return res.status(403).json({
                success: false,
                message: "User profile not found."
            });
        }

        if (profile.role !== "organizer") {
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


// --------------------------------------------------
// HELPER: Validate event fields
// --------------------------------------------------

function validateEvent(data, isUpdate = false) {
    const requiredFields = [
        "title",
        "description",
        "event_date",
        "venue",
        "category",
        "capacity"
    ];

    if (!isUpdate) {
        for (const field of requiredFields) {
            if (
                data[field] === undefined ||
                data[field] === null ||
                data[field] === ""
            ) {
                return `${field} is required.`;
            }
        }
    }

    if (data.title !== undefined &&
        (typeof data.title !== "string" || !data.title.trim())) {
        return "Enter a valid event title.";
    }

    if (data.description !== undefined &&
        (typeof data.description !== "string" || !data.description.trim())) {
        return "Enter a valid event description.";
    }

    if (data.venue !== undefined &&
        (typeof data.venue !== "string" || !data.venue.trim())) {
        return "Enter a valid venue.";
    }

    if (data.category !== undefined &&
        (typeof data.category !== "string" || !data.category.trim())) {
        return "Enter a valid category.";
    }

    if (data.event_date !== undefined) {
        const date = new Date(data.event_date);

        if (Number.isNaN(date.getTime())) {
            return "Enter a valid event date.";
        }

        if (date <= new Date()) {
            return "Event date must be in the future.";
        }
    }

    if (data.capacity !== undefined) {
        if (
            !Number.isInteger(data.capacity) ||
            data.capacity <= 0
        ) {
            return "Capacity must be a positive whole number.";
        }
    }

    if (data.status !== undefined &&
        !["draft", "published", "cancelled"].includes(data.status)) {
        return "Invalid event status.";
    }

    return null;
}


// --------------------------------------------------
// 1. GET ALL UPCOMING EVENTS
// GET /api/events
// --------------------------------------------------

router.get("/", async (req, res) => {
    try {
        const {
            search,
            category,
            from,
            to,
            page = 1,
            limit = 20
        } = req.query;

        const pageNumber = Number(page);
        const pageSize = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            pageNumber < 1 ||
            !Number.isInteger(pageSize) ||
            pageSize < 1 ||
            pageSize > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination values."
            });
        }

        let query = supabase
            .from("events")
            .select("*")
            .eq("status", "published")
            .gte("event_date", new Date().toISOString())
            .order("event_date", { ascending: true });

        // Search events by title.
        if (search && search.trim()) {
            const safeSearch = search.trim().replace(/[%_]/g, "");
            query = query.ilike("title", `%${safeSearch}%`);
        }

        // Filter events by category.
        if (category && category.trim()) {
            query = query.ilike("category", category.trim());
        }

        // Optional date filters.
        if (from) {
            const fromDate = new Date(from);

            if (Number.isNaN(fromDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid starting date."
                });
            }

            query = query.gte("event_date", fromDate.toISOString());
        }

        if (to) {
            const toDate = new Date(to);

            if (Number.isNaN(toDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid ending date."
                });
            }

            query = query.lte("event_date", toDate.toISOString());
        }

        const start = (pageNumber - 1) * pageSize;
        const end = start + pageSize - 1;

        query = query.range(start, end);

        const { data: events, error } = await query;

        if (error) {
            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "Events fetched successfully.",
            count: events.length,
            page: pageNumber,
            events
        });

    } catch (error) {
        console.error("Fetch events error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch events."
        });
    }
});


// --------------------------------------------------
// 2. GET EVENT DETAILS
// GET /api/events/:id
// --------------------------------------------------

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const { data: event, error } = await supabase
            .from("events")
            .select("*")
            .eq("id", id)
            .eq("status", "published")
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Event details fetched successfully.",
            event
        });

    } catch (error) {
        console.error("Event details error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch event details."
        });
    }
});


// --------------------------------------------------
// 3. CREATE EVENT
// POST /api/events
// ORGANIZER ONLY
// --------------------------------------------------

router.post("/", requireOrganizer, async (req, res) => {
    try {
        const {
            title,
            description,
            event_date,
            venue,
            category,
            capacity,
            status = "published"
        } = req.body;

        const validationError = validateEvent({
            title,
            description,
            event_date,
            venue,
            category,
            capacity,
            status
        });

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const newEvent = {
            title: title.trim(),
            description: description.trim(),
            event_date,
            venue: venue.trim(),
            category: category.trim(),
            capacity,
            status,
            created_by: req.user.id
        };

        const { data: event, error } = await req.userClient
            .from("events")
            .insert([newEvent])
            .select()
            .single();

        if (error) {
            throw error;
        }

        return res.status(201).json({
            success: true,
            message: "Event created successfully.",
            event
        });

    } catch (error) {
        console.error("Create event error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create event."
        });
    }
});


// --------------------------------------------------
// 4. UPDATE EVENT
// PUT /api/events/:id
// ORGANIZER ONLY
// --------------------------------------------------

router.put("/:id", requireOrganizer, async (req, res) => {
    try {
        const { id } = req.params;

        const allowedFields = [
            "title",
            "description",
            "event_date",
            "venue",
            "category",
            "capacity",
            "status"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update."
            });
        }

        const validationError = validateEvent(updates, true);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        // Check that this organizer owns the event.
        const { data: existingEvent, error: fetchError } =
            await req.userClient
                .from("events")
                .select("id, capacity")
                .eq("id", id)
                .eq("created_by", req.user.id)
                .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (!existingEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not own this event."
            });
        }

        // Prevent reducing capacity below confirmed registrations.
        if (
            updates.capacity !== undefined &&
            updates.capacity < existingEvent.capacity
        ) {
            const { count, error: countError } =
                await req.userClient
                    .from("registrations")
                    .select("id", {
                        count: "exact",
                        head: true
                    })
                    .eq("event_id", id)
                    .eq("status", "confirmed");

            if (countError) {
                throw countError;
            }

            if (updates.capacity < (count || 0)) {
                return res.status(400).json({
                    success: false,
                    message: "Capacity cannot be lower than confirmed registrations."
                });
            }
        }

        const { data: updatedEvent, error } = await req.userClient
            .from("events")
            .update(updates)
            .eq("id", id)
            .eq("created_by", req.user.id)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "Event updated successfully.",
            event: updatedEvent
        });

    } catch (error) {
        console.error("Update event error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update event."
        });
    }
});


// --------------------------------------------------
// 5. DELETE EVENT
// DELETE /api/events/:id
// ORGANIZER ONLY
// --------------------------------------------------

router.delete("/:id", requireOrganizer, async (req, res) => {
    try {
        const { id } = req.params;

        const { data: deletedEvent, error } = await req.userClient
            .from("events")
            .delete()
            .eq("id", id)
            .eq("created_by", req.user.id)
            .select("id, title")
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!deletedEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not own this event."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully.",
            event: deletedEvent
        });

    } catch (error) {
        console.error("Delete event error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete event."
        });
    }
});


// --------------------------------------------------
// EXPORT ROUTER
// --------------------------------------------------

module.exports = router;
