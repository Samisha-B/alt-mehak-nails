import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { supabase } from '../lib/supabase.js';
import { toRow, valid } from './sizeUtil.js';

// Shown under the Size Finder result so a logged-in customer can keep their measurements
export default function SaveSizes({ vals }) {
  const { user } = useAuth();
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  if (!supabase) return null;

  if (!user) {
    return (
      <p className='note'>
        Want to keep these?{' '}
        <a href='#/login' onClick={() => { try { sessionStorage.setItem('an_next', '#size'); } catch (e) { /* ignore */ } }}>Log in</a>
        {' '}to save them to your account.
      </p>
    );
  }

  async function save() {
    setBusy(true);
    setState('');
    const rows = ['left', 'right']
      .filter((h) => valid(vals[h]))
      .map((h) => ({ user_id: user.id, label: h === 'left' ? 'Left hand' : 'Right hand', ...toRow(vals[h]) }));
    const { error } = rows.length ? await supabase.from('nail_sizes').insert(rows) : { error: { message: 'nothing to save' } };
    setState(error ? 'Could not save. Try again.' : 'saved');
    setBusy(false);
  }

  return (
    <div>
      <button type='button' className='btn' onClick={save} disabled={busy || state === 'saved'}>
        {state === 'saved' ? 'saved to your account' : 'save these sizes to my account'}
      </button>
      {state === 'saved' && <p className='note'>Find them any time in <a href='#/account/sizes'>my nail sizes</a>.</p>}
      {state && state !== 'saved' && <p className='note' role='alert'>{state}</p>}
    </div>
  );
}
