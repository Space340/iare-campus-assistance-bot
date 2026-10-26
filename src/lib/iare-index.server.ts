import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

export function publicIndexClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('Website index unavailable');
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

export async function retrieveIndexed(question: string) {
  const { data, error } = await publicIndexClient().rpc('search_iare_sources', { question });
  if (error) { console.error('Index retrieval failed', error.message); return []; }
  return (data ?? []).map(s => ({ title: s.title, url: s.url, text: s.content, ok: true, chars: s.content.length, ms: 0 }));
}