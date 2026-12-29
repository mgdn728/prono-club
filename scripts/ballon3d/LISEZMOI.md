# Ballon 3D de l'accueil

`ballon.src.js` est la source ; `vendor/ballon.js` est le fichier chargé par le site (Three.js inclus, réduit à ce qui sert).
La page ne le télécharge que si l'appareil le supporte (voir `v4.js`, fonction `niveau`). Sinon elle affiche `img/ballon.webp`, une photo du même ballon.

Reconstruire après une modification :

```bash
npm install --no-save three@0.188 esbuild
npx esbuild scripts/ballon3d/ballon.src.js --bundle --minify --format=esm --legal-comments=eof --outfile=vendor/ballon.js
```

Puis augmenter `?v=` de `vendor/ballon.js` dans `v4.js` et `sw.js`.
