# Lumière — Musée des arts (landing page)

Version v26, 5 décembre 2026 : site en anglais, typo Spectral + Hanken Grotesk ; après le port, un mur sombre (exposition en défilement horizontal, lampes de tableau qui s'allument au passage) ; billetterie semaine par semaine, en étapes numérotées.

## Lancer en local

La page charge ses salles 3D dans des iframes et utilise des modules JavaScript : elle doit être servie par un petit serveur web (un double-clic sur `index.html` ne suffit pas).

Dans un terminal, depuis ce dossier :

```bash
python3 -m http.server 8080
```

Puis ouvrir http://localhost:8080

Une connexion internet est nécessaire : three.js (jsDelivr) et les polices Spectral + Hanken Grotesk (Google Fonts) viennent d'un CDN.

## Mettre en ligne

Le dossier est statique : il se dépose tel quel sur Netlify, Vercel, GitHub Pages ou n'importe quel hébergement.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | la landing : hero, salles, exposition, collection, programme, billetterie, pied de page |
| `hall-seul-dev.html` | salle 1, le hall et son éclat (iframe) |
| `sculpture.html` | salle 2, la salle des antiques (iframe, modèles intégrés) |
| `landing-toile.js` | les toiles qui se déchirent : celle de la salle des antiques, puis le grand paysage de la galerie qui s'ouvre sur le port au couchant |
| `galerie-dev.html` | salle 3, la galerie (iframe) |
| `assets/` | textures, toiles et vignettes |

La billetterie est une démo : elle calcule le total et affiche un code de confirmation, sans paiement ni envoi.
