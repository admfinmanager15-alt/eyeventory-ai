# Eyeventory AI

Eyeventory AI est une application web de gestion d’inventaire optique, pensée pour les boutiques d’optique, avec :
- authentification utilisateur,
- tableau de bord d’administration,
- gestion des produits,
- import/export JSON,
- analyse d’image assistée.

## Déploiement en ligne

Le site est déjà prêt pour un déploiement statique sur :
- GitHub Pages,
- Netlify,
- Vercel.

### Option 1 : GitHub Pages
1. Assurez-vous que le dépôt distant existe bien et pointe vers le bon repository GitHub.
2. Poussez la branche principale du projet vers GitHub.
3. Dans les paramètres du dépôt, activez GitHub Pages avec la source “GitHub Actions”.
4. Le workflow présent dans [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) déploiera automatiquement le site à chaque push sur la branche main.

### Option 2 : Netlify
1. Connectez votre dépôt Netlify.
2. Déployez le dossier racine.
3. Le site sera publié automatiquement.

### Option 3 : Vercel
1. Connectez votre dépôt Vercel.
2. Déployez le dossier racine.
3. Le site sera publié automatiquement.

## Compte administrateur de démonstration
- Email : demo@eyeventory.ai
- Mot de passe : demo123
