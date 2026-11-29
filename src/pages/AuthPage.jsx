import { useState } from 'react';
import { Camera, CalendarDays, Dumbbell, Lock, Mail, User, Utensils } from 'lucide-react';
import { DEMO, resetPassword, signIn, signUp } from '../lib/backend.js';
import { Spinner } from '../components/ui.jsx';

export default function AuthPage() {
  const [mode, setMode] = useState('signup');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    if (mode !== 'reset' && form.password.length < 8) { setMsg({ err: true, text: 'Le mot de passe doit contenir au moins 8 caractères.' }); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const res = await signUp(form.email, form.password, form.name.trim());
        if (res.needsConfirmation) setMsg({ err: false, text: 'Compte créé ! Clique sur le lien reçu par email pour l’activer, puis connecte-toi.' });
      } else if (mode === 'login') {
        await signIn(form.email, form.password);
      } else {
        await resetPassword(form.email);
        setMsg({ err: false, text: 'Si un compte existe, un email de réinitialisation vient d’être envoyé.' });
      }
    } catch (err) { setMsg({ err: true, text: err.message }); }
    setBusy(false);
  }

  const features = [
    { icon: CalendarDays, text: 'Un programme sur mesure selon ton objectif et ton délai' },
    { icon: Dumbbell, text: '100+ exercices illustrés avec photos et vidéos' },
    { icon: Camera, text: 'Scanne ton assiette pour connaître ses calories' },
    { icon: Utensils, text: 'Calories et protéines calculées pour toi' },
  ];

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-lime-400/20 via-gray-950 to-orange-500/10 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime-400 text-black"><Dumbbell className="h-5 w-5" /></span>
          <span className="font-display text-2xl font-bold uppercase">Mass<span className="text-lime-400">Lab</span></span>
        </div>
        <div>
          <h1 className="font-display text-6xl font-bold uppercase leading-[.95]">Ton objectif.<br /><span className="text-lime-400">Ton programme.</span></h1>
          <ul className="mt-8 space-y-4">
            {features.map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-gray-300">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/5"><f.icon className="h-5 w-5 text-lime-400" /></span>{f.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-gray-500">Prise de masse · Perte de poids · Fessiers · Remise en forme</p>
      </section>

      <section className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="font-display text-3xl font-bold uppercase">Mass<span className="text-lime-400">Lab</span></span>
            <p className="mt-1 text-sm text-gray-400">Programme sportif personnalisé + calories + scan de repas.</p>
          </div>
          <h2 className="font-display text-3xl font-bold uppercase">
            {mode === 'signup' ? 'Créer mon compte' : mode === 'login' ? 'Connexion' : 'Mot de passe oublié'}
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            {mode === 'signup' ? 'Gratuit, en 30 secondes.' : mode === 'login' ? 'Content de te revoir !' : 'On t’envoie un lien par email.'}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3">
            {mode === 'signup' && (
              <Field icon={User} label="Prénom"><input className="inp pl-10" required autoComplete="given-name" value={form.name} onChange={set('name')} placeholder="Ton prénom" /></Field>
            )}
            <Field icon={Mail} label="Email"><input className="inp pl-10" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="toi@exemple.com" /></Field>
            {mode !== 'reset' && (
              <Field icon={Lock} label="Mot de passe">
                <input className="inp pl-10" type="password" required minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} placeholder="8 caractères minimum" />
              </Field>
            )}
            {msg && <p className={`rounded-xl p-3 text-sm ${msg.err ? 'bg-red-500/10 text-red-300' : 'bg-lime-400/10 text-lime-200'}`} role="alert">{msg.text}</p>}
            <button className="btn-primary w-full" disabled={busy}>
              {busy && <Spinner className="h-4 w-4" />}
              {mode === 'signup' ? 'Créer mon compte' : mode === 'login' ? 'Se connecter' : 'Envoyer le lien'}
            </button>
          </form>

          <div className="mt-5 space-y-2 text-center text-sm text-gray-400">
            {mode === 'signup' ? (
              <p>Déjà un compte ? <button className="font-semibold text-lime-400" onClick={() => { setMode('login'); setMsg(null); }}>Se connecter</button></p>
            ) : (
              <p>Pas encore de compte ? <button className="font-semibold text-lime-400" onClick={() => { setMode('signup'); setMsg(null); }}>Créer un compte</button></p>
            )}
            {mode === 'login' && !DEMO && <button className="text-xs text-gray-500 hover:text-gray-300" onClick={() => { setMode('reset'); setMsg(null); }}>Mot de passe oublié ?</button>}
          </div>
          {DEMO && <p className="mt-8 rounded-xl border border-orange-400/20 bg-orange-400/10 p-3 text-xs text-orange-200">Mode démo : Supabase n’est pas encore configuré, ton compte est enregistré uniquement dans ce navigateur.</p>}
        </div>
      </section>
    </div>
  );
}

function Field({ icon: Icon, label, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        {children}
      </span>
    </label>
  );
}
