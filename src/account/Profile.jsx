import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { supabase } from '../lib/supabase.js';
import { api } from '../lib/api.js';

export default function Profile() {
  const { user, profile, refreshProfile, updatePassword } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [pw, setPw] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name || '');
      setPhone(profile.phone || '');
      setConsent(Boolean(profile.marketing_consent));
    }
  }, [profile]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setNote('');
    const { error } = await supabase.from('profiles').update({ full_name: name.trim() || null, phone: phone.trim() || null, marketing_consent: consent }).eq('id', user.id);
    setNote(error ? 'Could not save. Try again.' : 'Saved.');
    if (!error) await refreshProfile();
    setBusy(false);
  }

  async function changePw(e) {
    e.preventDefault();
    if (pw.length < 8) {
      setNote('Password needs at least 8 characters.');
      return;
    }
    const { error } = await updatePassword(pw);
    setNote(error ? error.message : 'Password updated.');
    if (!error) setPw('');
  }

  async function logoutAll() {
    await supabase.auth.signOut({ scope: 'global' });
    window.location.hash = '#/';
  }

  async function requestDelete() {
    setBusy(true);
    setNote('');
    try {
      await api('account/action', { method: 'POST', body: { action: 'delete_account' } });
      setDeleted(true);
      setAskDelete(false);
    } catch (e) {
      setNote(e.message);
    }
    setBusy(false);
  }

  return (
    <div className='acct-stack'>
      <div className='acct-card'>
        <form onSubmit={save} className='authform'>
          <label className='auth-f'>name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete='name' /></label>
          <label className='auth-f'>phone<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode='tel' maxLength={15} autoComplete='tel' /></label>
          <label className='auth-check'><input type='checkbox' checked={consent} onChange={(e) => setConsent(e.target.checked)} /> email me about drops and offers</label>
          <button className='btn pink' disabled={busy}>save profile</button>
        </form>
        <form onSubmit={changePw} className='authform acct-pw'>
          <label className='auth-f'>new password<input type='password' value={pw} onChange={(e) => setPw(e.target.value)} autoComplete='new-password' minLength={8} /></label>
          <button className='btn'>change password</button>
        </form>
        <p className='auth-ok' role='status' aria-live='polite'>{note}</p>
      </div>

      <div className='acct-card'>
        <p className='micro'>security</p>
        <p className='auth-sub'>Signed in somewhere you do not recognise? Log out of every device at once.</p>
        <button type='button' className='btn' onClick={logoutAll}>log out of all devices</button>
      </div>

      <div className='acct-card'>
        <p className='micro'>delete my account</p>
        {deleted ? (
          <p className='auth-ok' role='status'>Request received. We will delete your account details within 30 days. Past orders are kept for accounting, without your personal details where the law allows.</p>
        ) : askDelete ? (
          <>
            <p className='auth-warn'>This asks us to delete your account and saved data. It cannot be undone once we process it.</p>
            <div className='acct-actions'>
              <button type='button' className='btn pink' disabled={busy} onClick={requestDelete}>yes, request deletion</button>
              <button type='button' className='btn' onClick={() => setAskDelete(false)}>keep my account</button>
            </div>
          </>
        ) : (
          <button type='button' className='btn' onClick={() => setAskDelete(true)}>request account deletion</button>
        )}
      </div>
    </div>
  );
}
