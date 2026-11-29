# SNFit — coach sportif personnalisé

Site en ligne : https://snfit.github.io

Application web (React + Vite + Tailwind) :

- **Comptes** (email + mot de passe) avec données synchronisées sur tous les appareils (Supabase).
- **Questionnaire** : profil, objectif (prise de masse, perte de poids, fessiers & galbe, remise en forme), poids visé et délai.
  L'app vérifie que le délai est réaliste et propose un délai sain sinon.
- **Programme généré automatiquement** selon l'objectif, le niveau, le nombre de jours, la durée des séances et le matériel
  (salle, haltères, élastiques, poids du corps). Durée estimée de chaque séance, finisher cardio pour la perte de poids.
- **103 exercices illustrés** (2 photos départ/arrivée animées + lien vidéo YouTube), technique pas à pas, bouton « Changer d'exercice ».
- **Suivi de séance** : séries à cocher, charges en kg mémorisées, chronomètre de repos avec bip et vibration.
- **Nutrition** : calories, protéines, glucides, lipides et eau calculés pour l'objectif ; journal des repas.
- **Scan de repas** : photo de l'assiette avec le téléphone → analyse par l'IA Claude → calories et macros à l'écran.
- **Suivi** : pesées, courbe de poids avec ligne d'objectif, historique des séances.

Images des exercices : [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domaine public (Unlicense).

---

## 1. Lancer en local (mode démo)

Il faut [Node.js](https://nodejs.org) 18 ou plus.

```powershell
npm install
npm run dev
```

Ouvre http://localhost:5173. Sans configuration, l'app tourne en **mode démo** : les comptes sont enregistrés
dans le navigateur et le scan affiche un exemple de résultat.

Pour tester sur ton téléphone (même Wi-Fi) : ouvre l'adresse « Network » affichée par `npm run dev`.

## 2. Brancher les vrais comptes (Supabase, gratuit au départ)

1. Crée un compte sur https://supabase.com puis un **nouveau projet**.
2. Dans **SQL Editor**, colle le contenu de `supabase/schema.sql` et clique sur **Run**.
3. Dans **Project Settings → API**, copie **Project URL** et la clé **anon public**.
4. Copie `.env.example` en `.env` et colle ces deux valeurs.
5. Relance `npm run dev` : la bannière « Mode démo » disparaît.

Par défaut, Supabase demande de confirmer l'adresse email à l'inscription (Authentication → Sign In / Providers → Email).

## 3. Activer le scan de repas (clé API Claude)

1. Crée une clé API sur https://console.anthropic.com (API Keys). L'utilisation est payante à l'usage :
   compte **environ 3 à 5 centimes d'euro par scan** avec le modèle par défaut (Claude Opus 5.5).
   Tu peux fixer une limite de dépense mensuelle dans la console.
2. Installe la CLI Supabase : https://supabase.com/docs/guides/cli
3. Dans ce dossier :

```powershell
supabase login
supabase link --project-ref TON_ID_DE_PROJET
supabase secrets set ANTHROPIC_API_KEY=ta_cle_api
supabase functions deploy scan-meal
```

La clé API reste sur le serveur : elle n'est jamais envoyée au navigateur. Seuls les utilisateurs connectés peuvent scanner.

Pour un scan moins cher, tu peux choisir un autre modèle : `supabase secrets set SCAN_MODEL=claude-haiku-5-5`
(environ 20 fois moins cher, estimations un peu moins précises).

## 4. Mettre le site en ligne

Le plus simple : [Vercel](https://vercel.com) ou [Netlify](https://netlify.com).

1. Mets ce dossier sur GitHub.
2. Importe le dépôt dans Vercel/Netlify (commande de build `npm run build`, dossier `dist`).
3. Ajoute les variables d'environnement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
4. Dans Supabase → Authentication → URL Configuration, mets l'adresse de ton site dans **Site URL**.

L'appareil photo du téléphone ne s'ouvre que sur un site en **https** (c'est automatique sur Vercel/Netlify).

## Scripts utiles

- `npm run check:exercises` : vérifie que chaque exercice existe dans la base d'images.
- `node scripts/check-plans.mjs` : génère les 960 combinaisons de programmes et signale les séances incomplètes.

## Structure

```
src/
  data/exercises.js     catalogue des exercices (FR) + images
  lib/plan.js           générateur de programme + calculs nutritionnels
  lib/backend.js        comptes, sauvegarde, scan (Supabase ou mode démo)
  pages/                écrans (Accueil, Programme, Nutrition, Suivi, Exercices, Profil…)
supabase/
  schema.sql            table + règles de sécurité
  functions/scan-meal/  fonction serveur qui appelle l'API Claude
```

> Informations générales : l'application ne remplace pas l'avis d'un médecin ou d'un diététicien.
