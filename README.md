# Greg Games

Des mini-jeux quotidiens sur des univers qu'on aime : Hollow Knight, Clash Royale, Outer Wilds, Clair Obscur, MCU, Game of Thrones, Harry Potter…

Chaque univers propose plusieurs modes (Classique, Image, Citation, Carte, Quiz), avec un **défi du jour** identique pour tout le monde et un mode **illimité**.

## Lancer le projet

Il faut Node.js 22 ou plus.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Commande            | Rôle                                         |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Serveur de développement                     |
| `npm test`          | Tests (logique de jeu + validation des données) |
| `npm run lint`      | ESLint                                       |
| `npm run typecheck` | Vérification TypeScript                      |
| `npm run build`     | Build de production                          |

## Comment c'est organisé

L'idée centrale : **les modes de jeu sont codés une seule fois, les univers ne sont que des données.**

```
src/
├── app/                      Pages (Next.js App Router)
│   ├── page.tsx              Accueil : la liste des univers
│   ├── [universe]/page.tsx   Page d'un univers : ses modes
│   └── [universe]/[mode]/    Page d'un jeu
├── modes/
│   ├── index.ts              Liste des modes (Classique, Image, Citation…)
│   └── classic/              Moteur du mode Classique (générique)
├── universes/
│   ├── index.ts              Registre des univers (nom, couleur, modes dispo)
│   └── hollow-knight/        Données de chaque univers
└── lib/                      Défi du jour, sauvegarde locale…
```

- **Défi du jour** : calculé à partir de la date (heure de Paris), sans serveur. Les réponses ne se répètent pas avant que tout le jeu de données soit passé.
- **Sauvegarde** : la progression et les séries sont dans le navigateur du joueur (`localStorage`).

## Ajouter un univers au mode Classique

1. Crée `src/universes/<id>/classique.ts` sur le modèle de `hollow-knight/classique.ts` : la liste des attributs (`exact`, `multi`, `ordinal`, `number`) et la liste des entités.
2. Dans `src/universes/index.ts`, branche les données (`classique: ...`) et ajoute `classique: true` dans `modes`.
3. `npm test` vérifie les données : identifiants uniques, valeurs manquantes, valeurs hors liste…

> Les `id` des entités ne doivent jamais changer une fois en ligne : ils servent au défi du jour et aux sauvegardes des joueurs.

## Feuille de route

- [x] Setup : Next.js, TypeScript, Tailwind, tests, CI, déploiement
- [x] Mode Classique générique + Hollow Knight
- [ ] Clash Royale dans le mode Classique (valide que le moteur est vraiment générique)
- [ ] Modes Image, Citation, Carte, Quiz
- [ ] Images des personnages
- [ ] Autres univers : Outer Wilds, Clair Obscur, MCU, Game of Thrones, Harry Potter
- [ ] Plus tard : comptes, classements, version anglaise

## Droits

Site de fan non officiel et sans but commercial. Les univers, noms et images appartiennent à leurs ayants droit (Team Cherry, Supercell, etc.).
