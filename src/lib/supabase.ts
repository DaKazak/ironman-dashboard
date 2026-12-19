import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://akuqmmbmytlrhlmytdrs.supabase.co';

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFrdXFtbWJteXRscmhsbXl0ZHJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2ODc4NDUsImV4cCI6MjExMzI2Mzg0NX0.f8rYnvBiAmsU38zoViMfwLb4q2mXEeQUZTfu_owdXZI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
