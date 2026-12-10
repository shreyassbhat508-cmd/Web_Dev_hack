const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY in environment.");
}

// Node < 22 lacks a global WebSocket; @supabase/realtime-js initializes eagerly on createClient().
const realtimeTransport = typeof WebSocket !== "undefined"
    ? WebSocket
    : class UnavailableWebSocket {
        constructor() {
            throw new Error("WebSocket is not available in this Node.js version.");
        }
    };

const baseOptions = {
    auth: {
        persistSession: false,
        autoRefreshToken: false
    },
    realtime: {
        transport: realtimeTransport
    }
};

const supabase = createClient(supabaseUrl, supabaseKey, baseOptions);

/**
 * Create a per-request Supabase client authenticated with a user's Bearer JWT.
 */
function createUserClient(token) {
    return createClient(supabaseUrl, supabaseKey, {
        ...baseOptions,
        global: {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    });
}

module.exports = supabase;
module.exports.createUserClient = createUserClient;
