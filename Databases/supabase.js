import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://yiiltdbyjuoftardrppo.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_qEQnqqiAWfIRNxy6YW00ZA_Jhmt4NW-';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
