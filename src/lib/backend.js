/*
 * Couche d'accès aux données.
 * - Avec Supabase configuré (.env) : vrais comptes + données en ligne + scan IA via Edge Function.
 * - Sans configuration : MODE DÉMO, comptes et données stockés dans ce navigateur.
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && anon ? createClient(url, anon) : null;
export const DEMO = !supabase;
// Le scan IA ne s'active que si VITE_SCAN_ENABLED=true (après déploiement de la fonction scan-meal)
export const SCAN_ENABLED = !!supabase && import.meta.env.VITE_SCAN_ENABLED === 'true';

/* ---------- utilitaires stockage local (mode démo) ---------- */
const ls = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const demoListeners = new Set();
const emitDemo = (user) => demoListeners.forEach((cb) => cb(user));

/* ---------- AUTHENTIFICATION ---------- */
export async function signUp(email, password, name) {
  email = email.trim().toLowerCase();
  if (supabase) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
    if (error) throw new Error(translateAuthError(error.message));
    return { user: data.user ? toUser(data.user) : null, needsConfirmation: !data.session };
  }
  const users = ls.get('ml_demo_users', {});
  if (users[email]) throw new Error('Un compte existe déjà avec cet email.');
  const user = { id: crypto.randomUUID(), email, name };
  users[email] = { ...user, hash: await sha256(email + ':' + password) };
  ls.set('ml_demo_users', users);
  ls.set('ml_demo_session', user);
  emitDemo(user);
  return { user, needsConfirmation: false };
}

export async function signIn(email, password) {
  email = email.trim().toLowerCase();
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(translateAuthError(error.message));
    return toUser(data.user);
  }
  const u = ls.get('ml_demo_users', {})[email];
  if (!u || u.hash !== (await sha256(email + ':' + password))) throw new Error('Email ou mot de passe incorrect.');
  const user = { id: u.id, email: u.email, name: u.name };
  ls.set('ml_demo_session', user);
  emitDemo(user);
  return user;
}

export async function resetPassword(email) {
  if (!supabase) throw new Error('En mode démo, le mot de passe ne peut pas être réinitialisé.');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin + window.location.pathname });
  if (error) throw new Error(translateAuthError(error.message));
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut();
  ls.del('ml_demo_session');
  emitDemo(null);
}

export async function getCurrentUser() {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    return data.session ? toUser(data.session.user) : null;
  }
  return ls.get('ml_demo_session');
}

export function onAuthChange(cb) {
  if (supabase) {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => cb(session ? toUser(session.user) : null));
    return () => data.subscription.unsubscribe();
  }
  demoListeners.add(cb);
  return () => demoListeners.delete(cb);
}

const toUser = (u) => ({ id: u.id, email: u.email, name: u.user_metadata?.name || u.email.split('@')[0] });

function translateAuthError(msg) {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Email ou mot de passe incorrect.';
  if (m.includes('already registered')) return 'Un compte existe déjà avec cet email.';
  if (m.includes('email not confirmed')) return 'Confirme ton adresse email (regarde ta boîte de réception).';
  if (m.includes('password')) return 'Mot de passe trop faible : 8 caractères minimum.';
  if (m.includes('rate limit')) return 'Trop de tentatives, réessaie dans quelques minutes.';
  return msg;
}

/* ---------- DONNÉES UTILISATEUR ---------- */
export async function loadUserData(userId) {
  if (supabase) {
    const { data, error } = await supabase.from('app_state').select('data').eq('user_id', userId).maybeSingle();
    if (error) throw new Error('Impossible de charger tes données : ' + error.message);
    return data?.data || null;
  }
  return ls.get(`ml_data_${userId}`);
}

export async function saveUserData(userId, data) {
  if (supabase) {
    const { error } = await supabase.from('app_state').upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return;
  }
  ls.set(`ml_data_${userId}`, data);
}

/* ---------- SCAN DE REPAS ---------- */
export class ScanUnavailableError extends Error {}

export async function scanMeal(base64, mediaType) {
  if (!SCAN_ENABLED) throw new ScanUnavailableError('Le scan IA demande la configuration serveur (Supabase + clé API Claude).');
  const { data, error } = await supabase.functions.invoke('scan-meal', { body: { image: base64, mediaType } });
  if (error) {
    let msg = 'Le scan a échoué. Réessaie avec une photo plus nette.';
    try { const body = await error.context?.json(); if (body?.error) msg = body.error; } catch { /* ignore */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

// Exemple de résultat pour tester l'interface en mode démo
export const SAMPLE_SCAN = {
  is_food: true,
  dish: 'Poulet grillé, riz basmati et brocolis (exemple)',
  items: [
    { name: 'Blanc de poulet grillé', quantity_g: 150, kcal: 248, protein_g: 46, carbs_g: 0, fat_g: 5 },
    { name: 'Riz basmati cuit', quantity_g: 180, kcal: 234, protein_g: 5, carbs_g: 51, fat_g: 1 },
    { name: 'Brocolis vapeur', quantity_g: 120, kcal: 41, protein_g: 3, carbs_g: 8, fat_g: 0 },
    { name: 'Huile d’olive', quantity_g: 8, kcal: 71, protein_g: 0, carbs_g: 0, fat_g: 8 },
  ],
  total: { kcal: 594, protein_g: 54, carbs_g: 59, fat_g: 14 },
  confidence: 'moyenne',
  notes: 'Exemple affiché en mode démo. Les quantités sont estimées à partir de la taille de l’assiette.',
};
