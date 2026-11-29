/* État global : utilisateur connecté, données, programme et objectifs nutritionnels calculés. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getCurrentUser, loadUserData, onAuthChange, saveUserData } from './lib/backend.js';
import { computeNutrition, generatePlan } from './lib/plan.js';

export const emptyData = () => ({
  version: 1, profile: null, goal: null, swaps: {}, active: {}, lastLoads: {},
  workouts: [], meals: [], weights: [],
});

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = chargement
  const [data, setData] = useState(null);
  const [saveState, setSaveState] = useState('saved');
  const [error, setError] = useState(null);
  const saveTimer = useRef(null);
  const latest = useRef(null);

  useEffect(() => {
    let alive = true;
    getCurrentUser().then((u) => alive && setUser(u)).catch(() => alive && setUser(null));
    const off = onAuthChange((u) => setUser((prev) => (prev?.id === u?.id ? prev : u)));
    return () => { alive = false; off(); };
  }, []);

  useEffect(() => {
    if (!user) { setData(null); return; }
    let alive = true;
    setError(null);
    loadUserData(user.id)
      .then((d) => { if (alive) setData({ ...emptyData(), ...(d || {}) }); })
      .catch((e) => { if (alive) { setError(e.message); setData(emptyData()); } });
    return () => { alive = false; };
  }, [user?.id]);

  const flush = useCallback(async () => {
    if (!user || !latest.current) return;
    try { await saveUserData(user.id, latest.current); setSaveState('saved'); }
    catch { setSaveState('error'); }
  }, [user]);

  const update = useCallback((fn) => {
    setData((prev) => {
      const next = fn(structuredClone(prev));
      latest.current = next;
      setSaveState('saving');
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, 600);
      return next;
    });
  }, [flush]);

  useEffect(() => {
    const onHide = () => { if (saveTimer.current) { clearTimeout(saveTimer.current); flush(); } };
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, [flush]);

  const currentWeight = useMemo(() => {
    if (!data?.profile) return null;
    const w = [...(data.weights || [])].sort((a, b) => a.date.localeCompare(b.date)).pop();
    return w ? w.weight : +data.profile.weight;
  }, [data]);

  const plan = useMemo(() => (data?.profile && data?.goal ? generatePlan(data.profile, data.goal, data.swaps) : null), [data?.profile, data?.goal, data?.swaps]);
  const nutrition = useMemo(
    () => (data?.profile && data?.goal ? computeNutrition({ ...data.profile, weight: currentWeight }, data.goal) : null),
    [data?.profile, data?.goal, currentWeight],
  );

  const value = { user, data, update, plan, nutrition, currentWeight, saveState, error };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
