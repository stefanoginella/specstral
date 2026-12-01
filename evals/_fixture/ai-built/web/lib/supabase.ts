'use client';

import { createClient } from '@supabase/supabase-js';

// The browser client of the bookmarks sync.
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!);

// The bookmarks of the signed-in user, newest first.
export async function myBookmarks(userId: string) {
  const { data, error } = await supabase.from('bookmarks').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
