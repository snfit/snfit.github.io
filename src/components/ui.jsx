import { useEffect, useState } from 'react';
import { Dumbbell, Flame, HeartPulse, ImageOff, Sparkles, X } from 'lucide-react';
import { exerciseImages } from '../data/exercises.js';

export const GOAL_ICONS = { muscle: Dumbbell, fat_loss: Flame, glutes: Sparkles, tone: HeartPulse };

export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`fade-in max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-gray-900 sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/5 bg-gray-900/95 px-5 py-3 backdrop-blur">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">{title}</h2>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10" aria-label="Fermer"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Progress({ value, max, color = 'bg-lime-400', className = '' }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div className={`bar ${className}`}><div className={color} style={{ width: `${pct}%` }} /></div>;
}

export function PageTitle({ title, subtitle, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{title}</h1>
        {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/* Affiche les 2 photos de l'exercice en alternance (effet animation départ → arrivée). */
export function ExerciseMedia({ id, className = '', animate = true }) {
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);
  const imgs = exerciseImages(id);
  useEffect(() => {
    if (!animate) return;
    const t = setInterval(() => setFrame((f) => 1 - f), 1000);
    return () => clearInterval(t);
  }, [animate]);
  if (failed) {
    return <div className={`grid place-items-center bg-white/5 text-gray-600 ${className}`}><ImageOff className="h-6 w-6" /></div>;
  }
  return (
    <div className={`relative overflow-hidden bg-white ${className}`}>
      {imgs.map((src, i) => (
        <img key={src} src={src} alt="" loading="lazy" onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${frame === i ? 'opacity-100' : 'opacity-0'}`} />
      ))}
    </div>
  );
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-hidden="true" />;
}
