@AGENTS.md

## Projet

Site de mini-jeux quotidiens (style « -dle ») sur plusieurs univers. Interface et textes en français.

- Les modes de jeu (`src/modes/`) sont génériques ; un univers (`src/universes/`) ne fournit que des données. Ne pas coder de logique spécifique à un univers dans un mode.
- Les `id` des entités sont stables : ne jamais les renommer (défi du jour + sauvegardes des joueurs).
- Le défi du jour est calculé côté client à partir de la date de Paris (`src/lib/daily.ts`) : pas de serveur.
- Seul code serveur : la connexion Discord (`src/app/api/auth/`, `src/lib/session.ts`). Les jeux restent 100 % côté client.
- Seuls les univers de `OPEN_UNIVERSES` (`src/universes/index.ts`) sont accessibles ; les autres restent dans le code et les tests.
- L'habillage propre à un univers (polices, fond, musique) va dans `src/themes/`, jamais dans un mode.
- Tout ce qui lit la date, `Math.random` ou `localStorage` ne s'exécute que côté client (Cache Components est activé).
- Avant de pousser : `npm run lint && npm run typecheck && npm test && npm run build`.
- Données Hollow Knight : `wiki.json` est généré par `npm run wiki:hollow-knight` (ne pas l'éditer à la main) ; les corrections vont dans `overrides.ts`.
