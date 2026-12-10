const express = require("express");
const supabase = require("../config/supabase");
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

function validateEvent(data, isUpdate = false) {
    const requiredFields = [
        "title",
        "category",
        "venue",
        "starts_at",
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

    if (
        data.title !== undefined &&
        (typeof data.title !== "string" || !data.title.trim())
    ) {
        return "Enter a valid event title.";
    }

    if (data.description !== undefined && typeof data.description !== "string") {
        return "Enter a valid event description.";
    }

    if (
        data.category !== undefined &&
        (typeof data.category !== "string" || !data.category.trim())
    ) {
        return "Enter a valid category.";
    }

    if (
        data.venue !== undefined &&
        (typeof data.venue !== "string" || !data.venue.trim())
    ) {
        return "Enter a valid venue.";
    }

    if (data.starts_at !== undefined) {
        const date = new Date(data.starts_at);

        if (Number.isNaN(date.getTime())) {
            return "Enter a valid event start date/time.";
        }

        if (date <= new Date()) {
            return "Event start time must be in the future.";
        }
    }

    if (data.capacity !== undefined && parsePositiveInt(data.capacity) === null) {
        return "Capacity must be a positive whole number.";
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
            .rpc("get_events")
            .gt("starts_at", new Date().toISOString())
            .order("starts_at", { ascending: true });

        if (typeof search === "string" && search.trim()) {
            const safeSearch = search.trim().replace(/[%_]/g, "");
            if (safeSearch) {
                query = query.ilike("title", `%${safeSearch}%`);
            }
        }

        if (typeof category === "string" && category.trim()) {
            query = query.ilike("category", category.trim());
        }

        if (from) {
            const fromDate = new Date(from);

            if (Number.isNaN(fromDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid starting date."
                });
            }

            query = query.gte("starts_at", fromDate.toISOString());
        }

        if (to) {
            const toDate = new Date(to);

            if (Number.isNaN(toDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid ending date."
                });
            }

            query = query.lte("starts_at", toDate.toISOString());
        }

        const start = (pageNumber - 1) * pageSize;
        const end = start + pageSize - 1;

        const { data: events, error } = await query.range(start, end);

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
// 2. GET EVENT DETAILS (UPCOMING OR PAST)
// GET /api/events/:id
// --------------------------------------------------

router.get("/:id", async (req, res) => {
    try {
        const eventId = parsePositiveInt(req.params.id);

        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const { data: event, error } = await supabase
            .rpc("get_events")
            .eq("id", eventId)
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
// 3. CREATE EVENT (ORGANIZER ONLY)
// POST /api/events
// --------------------------------------------------

router.post("/", requireOrganizer, async (req, res) => {
    try {
        const {
            title,
            description = "",
            category,
            venue,
            starts_at,
            capacity
        } = req.body;

        const validationError = validateEvent({
            title,
            description,
            category,
            venue,
            starts_at,
            capacity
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
            category: category.trim(),
            venue: venue.trim(),
            starts_at: new Date(starts_at).toISOString(),
            capacity: parsePositiveInt(capacity)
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
// 4. UPDATE EVENT (ORGANIZER ONLY)
// PUT /api/events/:id
// --------------------------------------------------

router.put("/:id", requireOrganizer, async (req, res) => {
    try {
        const eventId = parsePositiveInt(req.params.id);

        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "venue",
            "starts_at",
            "capacity"
        ];

        const rawUpdates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                rawUpdates[field] = req.body[field];
            }
        }

        if (Object.keys(rawUpdates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update."
            });
        }

        const validationError = validateEvent(rawUpdates, true);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const updates = {};
        if (rawUpdates.title !== undefined) updates.title = rawUpdates.title.trim();
        if (rawUpdates.description !== undefined) updates.description = rawUpdates.description.trim();
        if (rawUpdates.category !== undefined) updates.category = rawUpdates.category.trim();
        if (rawUpdates.venue !== undefined) updates.venue = rawUpdates.venue.trim();
        if (rawUpdates.starts_at !== undefined) updates.starts_at = new Date(rawUpdates.starts_at).toISOString();
        if (rawUpdates.capacity !== undefined) updates.capacity = parsePositiveInt(rawUpdates.capacity);

        const { data: existingEvent, error: fetchError } = await req.userClient
            .from("events")
            .select("id, capacity")
            .eq("id", eventId)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (!existingEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        if (updates.capacity !== undefined) {
            const { count, error: countError } = await req.userClient
                .from("registrations")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("event_id", eventId);

            if (countError) {
                throw countError;
            }

            if (updates.capacity < (count || 0)) {
                return res.status(400).json({
                    success: false,
                    message: "Capacity cannot be lower than the registered count."
                });
            }
        }

        const { data: updatedEvent, error } = await req.userClient
            .from("events")
            .update(updates)
            .eq("id", eventId)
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
// 5. DELETE EVENT (ORGANIZER ONLY)
// DELETE /api/events/:id
// --------------------------------------------------

router.delete("/:id", requireOrganizer, async (req, res) => {
    try {
        const eventId = parsePositiveInt(req.params.id);

        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const { data: deletedEvent, error } = await req.userClient
            .from("events")
            .delete()
            .eq("id", eventId)
            .select("id, title")
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!deletedEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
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

module.exports = router;
