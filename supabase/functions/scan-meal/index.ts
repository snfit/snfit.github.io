// Supabase Edge Function : analyse la photo d'un repas avec Claude et renvoie calories + macros.
// Secrets requis : ANTHROPIC_API_KEY (supabase secrets set ANTHROPIC_API_KEY=...)
// Optionnel : SCAN_MODEL (par défaut claude-opus-5-5)
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const ITEM = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Nom de l’aliment en français' },
    quantity_g: { type: 'number', description: 'Quantité estimée en grammes' },
    kcal: { type: 'number' },
    protein_g: { type: 'number' },
    carbs_g: { type: 'number' },
    fat_g: { type: 'number' },
  },
  required: ['name', 'quantity_g', 'kcal', 'protein_g', 'carbs_g', 'fat_g'],
  additionalProperties: false,
};
const SCHEMA = {
  type: 'object',
  properties: {
    is_food: { type: 'boolean', description: 'false si la photo ne montre pas de nourriture' },
    dish: { type: 'string', description: 'Nom court du plat en français' },
    items: { type: 'array', items: ITEM },
    total: {
      type: 'object',
      properties: { kcal: { type: 'number' }, protein_g: { type: 'number' }, carbs_g: { type: 'number' }, fat_g: { type: 'number' } },
      required: ['kcal', 'protein_g', 'carbs_g', 'fat_g'],
      additionalProperties: false,
    },
    confidence: { type: 'string', enum: ['faible', 'moyenne', 'élevée'] },
    notes: { type: 'string', description: 'Une ou deux phrases : hypothèses sur les portions, sauces ou huile non visibles' },
  },
  required: ['is_food', 'dish', 'items', 'total', 'confidence', 'notes'],
  additionalProperties: false,
};

const SYSTEM = `Tu es un nutritionniste qui estime les apports d'un repas à partir d'une photo pour une application de suivi sportif francophone.
Identifie chaque aliment visible, estime sa quantité en grammes à partir des repères visuels (taille de l'assiette, couverts, emballages) et calcule calories, protéines, glucides et lipides avec des valeurs nutritionnelles standard (aliments cuits si cuits).
Compte l'huile, le beurre et les sauces probables, et indique-le dans les notes. Le total doit être la somme des aliments.
Si la photo ne montre pas de nourriture, mets is_food à false, items vide, total à 0 et explique dans notes.
Réponds en français.`;

const MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405);

  // Seuls les utilisateurs connectés peuvent scanner (évite l'usage abusif de la clé API)
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: 'Connecte-toi pour utiliser le scan.' }, 401);

  let body: { image?: string; mediaType?: string };
  try { body = await req.json(); } catch { return json({ error: 'Requête invalide.' }, 400); }
  const { image, mediaType = 'image/jpeg' } = body;
  if (!image || typeof image !== 'string') return json({ error: 'Aucune image reçue.' }, 400);
  if (!MEDIA.has(mediaType)) return json({ error: 'Format d’image non pris en charge.' }, 400);
  if (image.length > 6_000_000) return json({ error: 'Image trop lourde.' }, 413);

  const client = new Anthropic(); // lit ANTHROPIC_API_KEY
  try {
    const response = await client.beta.messages.create({
      model: Deno.env.get('SCAN_MODEL') || 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType as 'image/jpeg', data: image } },
          { type: 'text', text: 'Analyse ce repas et donne les calories et macronutriments.' },
        ],
      }],
    });

    if (response.stop_reason === 'refusal') return json({ error: 'Cette photo ne peut pas être analysée. Essaie une autre photo de ton assiette.' }, 422);
    if (response.stop_reason === 'max_tokens') return json({ error: 'Analyse interrompue, réessaie.' }, 502);
    const text = response.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') return json({ error: 'Réponse vide, réessaie.' }, 502);
    return json(JSON.parse(text.text));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'Trop de scans en même temps, réessaie dans une minute.' }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: 'Clé API Claude invalide côté serveur.' }, 500);
    if (err instanceof Anthropic.APIError) return json({ error: 'Le service d’analyse est indisponible, réessaie plus tard.' }, 502);
    console.error(err);
    return json({ error: 'Erreur pendant l’analyse.' }, 500);
  }
});
