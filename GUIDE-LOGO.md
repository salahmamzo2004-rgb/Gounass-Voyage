# Ajouter ou changer le logo (icône de l'app)

## Où sont les fichiers du logo
| Fichier | À quoi il sert |
|---|---|
| `www/assets/icons/icon-192.png` et `icon-512.png` | Icône de l'app installée depuis le navigateur |
| `www/assets/icons/icon-maskable-512.png` | Icône Android qui s'adapte à la forme du téléphone (rond, carré arrondi…) |
| `www/assets/icons/apple-touch-icon.png` | Icône sur iPhone (« Sur l'écran d'accueil ») |
| `www/assets/icons/favicon.png` | Petite icône dans l'onglet du navigateur |
| `www/assets/icons/logo-app.png` | Logo affiché sur l'écran d'ouverture de l'app |
| `assets/icon-only.png`, `icon-foreground.png`, `icon-background.png` | Icône de la vraie app Android / iPhone (Capacitor) |
| `assets/splash.png` et `splash-dark.png` | Écran de démarrage de la vraie app |

Le logo installé dans ce dossier est la **version A** (minibus et soleil).

## Changer pour la version B (le G)
1. Dans VS Code (liste de gauche), ouvre le dossier `logo-alternatif-B`.
2. Sélectionne **tous les fichiers** de `www-assets-icons`, glisse-les dans `www/assets/icons`, et clique sur **Remplacer**.
3. Sélectionne **tous les fichiers** de `assets` (dans `logo-alternatif-B`), glisse-les dans le dossier `assets` à la racine, et clique sur **Remplacer**.

## Mettre ton propre logo
Remplace les fichiers du tableau en **gardant exactement les mêmes noms**. Tailles : `icon-only.png` et `icon-foreground.png` 1024×1024, `icon-512.png` 512×512, `icon-192.png` 192×192, `apple-touch-icon.png` 180×180, `splash.png` 2732×2732.

## Voir le changement
1. **Ordinateur** : Ctrl+S, puis **Ctrl+Maj+R** dans le navigateur.
2. **Téléphone** : si l'app était déjà installée sur l'écran d'accueil, **supprime-la**, ouvre de nouveau l'adresse dans le navigateur et réinstalle-la. Le téléphone garde l'ancienne icône tant qu'on ne la réinstalle pas.
3. **Version en ligne (Netlify)** : remets le dossier `www` en ligne.
4. **Vraie app Android** : relance `npm run icones`, puis `npx cap sync android`, puis ▶ dans Android Studio.
