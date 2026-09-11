// ==========================================
// راناغور - إعداد Supabase
// ==========================================

const SUPABASE_URL = 'https://svlxlwdkqssfssicekee.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN2bHhsd2RrcXNzZnNzaWNla2VlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkwNTYzODMsImV4cCI6MjEwNDYzMjM4M30.sWAFSbBgIVKWwDccMKyom7atcyvp3QjijL2WSEr4bkQ';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    realtime: {
        params: {
            eventsPerSecond: 20
        }
    }
});
