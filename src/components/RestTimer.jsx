/* Chronomètre de repos global (flottant, visible depuis toutes les pages). */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pause, Play, Timer, X } from 'lucide-react';
import { fmtClock } from '../lib/utils.js';

const TimerCtx = createContext(null);
export const useTimer = () => useContext(TimerCtx);

let audioCtx = null;
function ensureAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { audioCtx = null; }
}
function beep() {
  ensureAudio();
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  [0, 0.28, 0.56].forEach((d, i) => {
    const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
    o.frequency.value = i === 2 ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.4, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + (i === 2 ? 0.45 : 0.2));
    o.connect(g).connect(audioCtx.destination);
    o.start(t0 + d); o.stop(t0 + d + 0.5);
  });
}

export function TimerProvider({ children }) {
  const [t, setT] = useState({ duration: 90, remaining: 90, endAt: 0, running: false, label: '' });
  const [, force] = useState(0);
  const [done, setDone] = useState(false);
  const ref = useRef(t); ref.current = t;

  useEffect(() => {
    const id = setInterval(() => {
      const cur = ref.current;
      if (!cur.running) return;
      if (Date.now() >= cur.endAt) {
        setT({ ...cur, running: false, remaining: 0 });
        beep();
        try { navigator.vibrate?.([200, 100, 200, 100, 300]); } catch { /* ignore */ }
        setDone(true); setTimeout(() => setDone(false), 2500);
      } else force((n) => n + 1);
    }, 250);
    return () => clearInterval(id);
  }, []);

  const start = useCallback((sec, label = '') => { ensureAudio(); setT({ duration: sec, remaining: sec, endAt: Date.now() + sec * 1000, running: true, label }); }, []);
  const toggle = useCallback(() => setT((c) => {
    if (c.running) return { ...c, running: false, remaining: Math.max(0, (c.endAt - Date.now()) / 1000) };
    ensureAudio();
    const rem = c.remaining > 0.05 ? c.remaining : c.duration;
    return { ...c, running: true, remaining: rem, endAt: Date.now() + rem * 1000 };
  }), []);
  const stop = useCallback(() => setT((c) => ({ ...c, running: false, remaining: c.duration, label: '' })), []);
  const adjust = useCallback((d) => setT((c) => ({
    ...c, duration: Math.max(15, c.duration + d),
    ...(c.running ? { endAt: Math.max(Date.now() + 1000, c.endAt + d * 1000) } : { remaining: Math.max(0, c.remaining + d) }),
  })), []);

  const remaining = t.running ? Math.max(0, (t.endAt - Date.now()) / 1000) : t.remaining;
  const active = t.running || (remaining > 0.05 && remaining < t.duration - 0.05);

  return (
    <TimerCtx.Provider value={{ ...t, remaining, active, start, toggle, stop, adjust }}>
      {children}
      {(active || done) && (
        <div className={`fade-in fixed bottom-[84px] right-4 z-40 flex items-center gap-1 rounded-2xl border border-white/10 bg-gray-900/95 py-1 pl-3 pr-1 shadow-2xl shadow-black/60 backdrop-blur lg:bottom-6 ${done ? 'flash' : ''}`}>
          <Timer className="h-4 w-4 text-lime-400" />
          <div className="px-1">
            <p className="font-display text-xl font-bold leading-none num">{done ? 'GO !' : fmtClock(remaining)}</p>
            {t.label && !done && <p className="max-w-[120px] truncate text-[10px] text-gray-500">{t.label}</p>}
          </div>
          {!done && <>
            <button onClick={() => adjust(15)} className="h-11 rounded-xl px-2 text-xs font-semibold text-gray-400 hover:bg-white/10" aria-label="Ajouter 15 secondes">+15</button>
            <button onClick={toggle} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10" aria-label={t.running ? 'Pause' : 'Reprendre'}>
              {t.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button onClick={stop} className="grid h-11 w-11 place-items-center rounded-xl text-gray-400 hover:bg-white/10" aria-label="Arrêter"><X className="h-4 w-4" /></button>
          </>}
        </div>
      )}
    </TimerCtx.Provider>
  );
}
