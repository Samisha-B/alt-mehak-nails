import { useState } from 'react';
import './content.css';

// Small dismissible announcement pill at the bottom of the screen. Text is shown as plain text.
export default function Announce({ text, on }) {
  const [gone, setGone] = useState(() => {
    try {
      return sessionStorage.getItem('an_annc') === text;
    } catch (e) {
      return false;
    }
  });
  if (on !== '1' || !text || gone) return null;
  const close = () => {
    try {
      sessionStorage.setItem('an_annc', text);
    } catch (e) {
      /* storage blocked */
    }
    setGone(true);
  };
  return (
    <div className='an-annc' role='status'>
      <span>{text}</span>
      <button type='button' aria-label='Dismiss announcement' onClick={close}>×</button>
    </div>
  );
}
