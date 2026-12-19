import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export const adm = (op, params = {}) => api('admin', { method: 'POST', body: { op, ...params } });

// Loads data from the admin endpoint. Pass skip=true to wait. reload() fetches again.
export function useAdm(op, params, skip) {
  const key = JSON.stringify(params || {});
  const [state, setState] = useState({ data: null, err: '', loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (skip) return undefined;
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    adm(op, JSON.parse(key))
      .then((data) => { if (alive) setState({ data, err: '', loading: false }); })
      .catch((e) => { if (alive) setState((s) => ({ ...s, err: e.message, loading: false })); });
    return () => { alive = false; };
  }, [op, key, tick, skip]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}
