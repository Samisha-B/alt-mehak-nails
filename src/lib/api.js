import { supabase } from './supabase.js';

// Calls our own /api functions. Sends the login token when there is one so the server knows who you are.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.authorization = 'Bearer ' + data.session.access_token;
  }
  const res = await fetch('/api/' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((json.error && json.error.message) || 'Request failed');
    err.code = json.error && json.error.code;
    err.status = res.status;
    throw err;
  }
  return json;
}
