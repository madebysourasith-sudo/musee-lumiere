# Lumiere — Musée des arts (landing page)

Version v50, 11 décembre 2026 : nouveau héros (grand titre, vitrine en verre pour l’exposition, adresse et horaires dans l’en-tête) et nouveau logo (fronton rayonnant). Le parcours : on entre par la façade et le grand escalier, la porte ouvre sur la Galerie, on plonge dans le grand paysage qui se déchire sur la salle des antiques, puis les lumières s'éteignent autour de la déesse et la page sort du noir. Fichiers allégés pour la mise en ligne (images recompressées, code sans commentaires).

## Lancer en local

La page charge ses salles 3D dans des iframes et utilise des modules JavaScript : elle doit être servie par un petit serveur web (un double-clic sur `index.html` ne suffit pas).

Dans un terminal, depuis ce dossier :

```bash
python3 -m http.server 8080
```

Puis ouvrir http://localhost:8080

Une connexion internet est nécessaire : three.js (jsDelivr) et les polices viennent d'un CDN.

## Mettre en ligne

Le dossier est statique : il se dépose tel quel sur Netlify, Vercel, GitHub Pages ou n'importe quel hébergement.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | la landing : héros, salles, collection, programme, billetterie, pied de page |
| `entree3d.html` | la façade, le grand escalier et la porte (iframe) |
| `galerie-dev.html` | la Galerie (iframe) |
| `sculpture.html` | la salle des antiques et la déesse (iframe, modèles intégrés) |
| `landing-toile.js` | les toiles qui se déchirent |
| `assets/` | textures, toiles et vignettes |
| `cover.jpg` | l'image de partage et de chargement |

La billetterie est une démo : elle calcule le total et affiche un code de confirmation, sans paiement ni envoi.
