@AGENTS.md

## Projet

Site de mini-jeux quotidiens (style « -dle ») sur plusieurs univers. Interface et textes en français.

- Les modes de jeu (`src/modes/`) sont génériques ; un univers (`src/universes/`) ne fournit que des données. Ne pas coder de logique spécifique à un univers dans un mode.
- Les `id` des entités sont stables : ne jamais les renommer (défi du jour + sauvegardes des joueurs).
- Le défi du jour est calculé côté client à partir de la date de Paris (`src/lib/daily.ts`) : pas de serveur.
- Tout ce qui lit la date, `Math.random` ou `localStorage` ne s'exécute que côté client (Cache Components est activé).
- Avant de pousser : `npm run lint && npm run typecheck && npm test && npm run build`.
- Données Hollow Knight : `wiki.json` est généré par `npm run wiki:hollow-knight` (ne pas l'éditer à la main) ; les corrections vont dans `overrides.ts`.
