# Wishi (version de test)

Listes de vœux partagées : photo, capture ou lien, réservations secrètes, cœurs, moments, listes des enfants.

- Appli web installable (PWA), hébergée sur GitHub Pages.
- Données : Supabase (tables `wishi_*`, voir `supabase/`).
- Code : `src/` (Preact + htm), bundlé dans `app.js` :

```
npm install
npx esbuild src/main.js --bundle --format=esm --minify --target=es2020 --outfile=app.js
```

Après une modification de `app.js` ou `styles.css`, augmenter `?v=` dans `index.html` et `sw.js`.
