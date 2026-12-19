import { supabase } from './supabase.js';

export async function subscribeNewsletter(email) {
  if (!supabase) return { ok: true };
  const { error } = await supabase.from('newsletter_subscribers').insert({ email: String(email).trim().toLowerCase() });
  if (error && error.code !== '23505') return { ok: false, error: 'Could not subscribe right now. Try again.' };
  return { ok: true };
}
