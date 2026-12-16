# Gounass Voyages : projet complet branché sur Supabase

## Pourquoi l'app du téléphone ne marchait plus quand l'ordinateur était éteint
L'app installée venait de l'adresse **locale** (`http://192.168.1.18:5500` ou `10.1.1.190:5500`) : c'est ton ordinateur qui la servait. Ordinateur éteint, plus d'app. La version en ligne, elle, est sur Netlify et marche **partout, tout le temps, sans l'ordinateur**. Il faut donc installer l'app depuis l'adresse **`https://….netlify.app`**, jamais depuis une adresse en 192.168 ou 10.x.

## ÉTAPE 1 : la base de données Supabase
**Ton ancien script est un script MySQL : il ne marche pas sur Supabase (qui est PostgreSQL).** Il n'a donc sûrement rien créé. Voici comment vérifier, puis comment le remplacer.

1. Supabase > **SQL Editor** > **New query**, colle ceci puis **Run** :
   `select table_name from information_schema.tables where table_schema = 'public' order by 1;`
   - Si tu vois `departs`, `reservations`, etc. **et** que l'ancien script avait marché (impossible en MySQL) : envoie-moi le résultat.
   - Si la liste est vide : c'est normal, passe à la suite.
2. Ouvre le fichier **`supabase/schema.sql`** de ce dossier (dans VS Code), **copie tout**, colle-le dans une nouvelle requête du SQL Editor, puis **Run**. Message attendu : « Success. No rows returned ».
3. Vérifie : nouvelle requête
   `select (select count(*) from lignes) as lignes, (select count(*) from departs) as departs;`
   Résultat attendu : **2 lignes, 4 départs**.
4. **Si le script dit « Des tables existent déjà »** : tu as des tables de même nom. Si elles ne contiennent rien d'important, lance d'abord
   `drop table if exists paiements, liste_attente, places_reservees, reservations, departs, lignes, personnel cascade;`
   puis relance `schema.sql`.
5. **Compte du gérant** : Supabase > **Authentication > Users > Add user > Create new user** (e-mail + mot de passe, coche **Auto Confirm User**). Puis dans le SQL Editor :
   `insert into personnel (user_id, nom, role) select id, 'Nom du gérant', 'gerant' from auth.users where email = 'ton-email@exemple.com';`
6. Dans **Authentication > Sign In / Providers**, désactive **Allow new users to sign up** (personne d'autre ne doit pouvoir créer de compte).

## ÉTAPE 2 : mettre l'app en ligne (Netlify)
1. Dézippe ce zip. Garde **un seul dossier** `gounass-voyages` (supprime les anciens).
2. Va sur https://app.netlify.com : ouvre ton site (par exemple `taupe-begonia-41e7fd`), onglet **Deploys**, et **glisse le dossier `www`** dans la zone « Drag and drop ». (Ou https://app.netlify.com/drop pour créer un nouveau site.)
3. Attends le message **Published**.

## ÉTAPE 3 : installer l'app sur le téléphone
1. **Supprime l'ancienne icône** (celle qui venait de l'adresse locale).
2. Ouvre `https://ton-site.netlify.app` dans Chrome (Android) ou Safari (iPhone).
3. Android : menu ⋮ > **Installer l'application**. iPhone : **Partager > Sur l'écran d'accueil**.
4. Vérifie le logo : ouvre `https://ton-site.netlify.app/assets/icons/icon-512.png`. Tu dois voir le minibus, le soleil et « GOUNASS VOYAGES ». Si ce n'est pas le cas, c'est l'ancien dossier qui est en ligne : refais l'étape 2 avec le dossier `www` de ce zip.

## ÉTAPE 4 : tester
- L'accueil montre les 4 départs de la base. Réserve 2 places, note le code du billet.
- Sur un **autre téléphone**, ouvre le même départ : les 2 places doivent être grises. Les réservations sont partagées.
- Onglet **Gérant** : connexion avec l'e-mail et le mot de passe du compte créé à l'étape 1. Tu peux créer un départ, changer la position du minibus, réserver au guichet, vérifier un billet, annuler un départ.

## Travailler dans VS Code
1. **Fichier > Ouvrir un dossier** > `gounass-voyages`. Extension **Live Server** (Ritwick Dey).
2. `www` > clic droit sur `index.html` > **Open with Live Server** (`http://127.0.0.1:5500/`).
3. Pour **tester sans toucher à la vraie base**, mets `url:""` et `key:""` dans `www/js/config.js` : l'app passe en mode démonstration.
4. Après chaque modification : remets le dossier `www` sur Netlify.

## Où modifier quoi
| Je veux changer… | Fichier |
|---|---|
| L'adresse et la clé Supabase | `www/js/config.js` (clé « publishable » seulement, **jamais** la clé secret / service_role) |
| Les départs, lignes, arrêts | dans l'app (onglet Gérant) ou dans Supabase > Table Editor |
| Les règles de remboursement (6 h) | `supabase/schema.sql`, fonction `annuler_reservation`, et le texte de `www/index.html` (`id="aid"`) |
| Les couleurs | `www/css/style.css`, tout en haut |
| Le logo | voir `GUIDE-LOGO.md` |
| Le nom | `www/index.html`, `www/manifest.webmanifest`, `capacitor.config.json` |

## Ce qui est en place côté sécurité
Les données des passagers (noms, téléphones) ne sont lisibles **que par le gérant connecté**. Un voyageur ne retrouve que son propre billet avec son code. La double réservation d'une place est impossible : c'est la base qui la refuse. Le mot de passe du gérant n'est jamais dans l'app : il est géré par Supabase.

## Pas encore fait
- Paiement automatique Wave / Orange Money (le mode de paiement est enregistré, mais le gérant marque le paiement à la main).
- Rappels envoyés automatiquement par SMS ou WhatsApp.
- Vraie application Android / iPhone (APK) : voir PWABuilder ou Capacitor.
- Pas de limite anti-abus sur les réservations (à ajouter avant un grand lancement).

## Si une erreur apparaît
- Écran d'accueil avec « mode démonstration » : la base est injoignable ou `schema.sql` n'a pas été lancé. Ouvre la console du navigateur (F12) et envoie-moi le message.
- « permission denied » / « row-level security » : relance la partie **DROITS D'ACCÈS** de `schema.sql`.
- Message rouge au moment de réserver : lis-le, il explique (place prise, départ passé…).
