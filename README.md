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
│   ├── index.ts              Liste des modes (Classique, Silhouette, Citation…)
│   ├── shared/               Commun à tous les modes : défi du jour / illimité, hardcore, stats, partage, recherche
│   ├── classic/              Mode Classique (générique)
│   └── silhouette/           Mode Silhouette (générique)
├── universes/
│   ├── index.ts              Registre des univers (nom, couleur, modes dispo)
│   └── hollow-knight/        Données de chaque univers
└── lib/                      Défi du jour, sauvegarde locale…
```

- **Défi du jour** : calculé à partir de la date (heure de Paris), sans serveur. Les réponses ne se répètent pas avant que tout le jeu de données soit passé.
- **Sauvegarde** : la progression et les séries sont dans le navigateur du joueur (`localStorage`).

## D'où viennent les données

Les personnages sont importés depuis les wikis communautaires grâce à leur API (MediaWiki), puis corrigés à la main.

**Hollow Knight & Silksong** : [hollowknight.wiki](https://hollowknight.wiki) (texte sous licence CC BY-SA 3.0, images © Team Cherry).

```bash
npm run wiki:hollow-knight             # met à jour wiki.json + télécharge les images manquantes
npm run wiki:hollow-knight -- --force  # retélécharge toutes les images
```

- `src/universes/hollow-knight/wiki.json` : généré par le script, ne pas modifier à la main.
- `src/universes/hollow-knight/overrides.ts` : les corrections manuelles (zones manquantes, genres, personnages à exclure…).
- `public/universes/hollow-knight/` : une vignette par personnage, hébergée sur le site (pas de lien direct vers le wiki).
- `public/universes/hollow-knight/silhouettes/` et `full/` : pour le mode Silhouette, fabriqués par le script (avec `sharp`) à partir de l'image principale de chaque page. La silhouette a un nom de fichier illisible pour ne pas dévoiler la réponse. Les images prises dans un décor (comptoir, buisson…) donnent de mauvaises silhouettes : on les retire avec `silhouette: false` dans `overrides.ts`.

**Mode hardcore** : le script range chaque personnage en « connu » ou « hardcore » (champ `hardcore` de `wiki.json`, avec la raison). Tous les boss et les PNJ marchands, voyageurs, de quête et maîtres du clou sont en mode normal ; les PNJ « divers », les pèlerins, les personnages génériques ou anonymes et ceux du mode Âme d'acier sont réservés au mode hardcore. Pour corriger un classement : `hardcore: false` (ou `true`) dans `overrides.ts`. Chaque mode a son propre défi du jour et ses propres stats.

Le script affiche à la fin les personnages sans zone, sans image ou au genre inconnu. Quand le wiki ne donne pas le genre, il est deviné à partir des pronoms (`"genderSource": "pronoms"` dans `wiki.json`) : à relire.

`scripts/lib/mediawiki.ts` marche avec n'importe quel wiki MediaWiki, dont tous les wikis Fandom (Harry Potter, MCU, Game of Thrones, Clair Obscur, Outer Wilds, Clash Royale…).

## Ajouter un univers au mode Classique

1. Crée `src/universes/<id>/classique.ts` sur le modèle de `hollow-knight/classique.ts` : la liste des attributs (`exact`, `multi`, `ordinal`, `number`) et la liste des entités.
2. Dans `src/universes/index.ts`, branche les données (`classique: ...`) et ajoute `classique: true` dans `modes`.
3. `npm test` vérifie les données : identifiants uniques, valeurs manquantes, valeurs hors liste…

> Les `id` des entités ne doivent jamais changer une fois en ligne : ils servent au défi du jour et aux sauvegardes des joueurs.

## Feuille de route

- [x] Setup : Next.js, TypeScript, Tailwind, tests, CI, déploiement
- [x] Mode Classique générique + Hollow Knight & Silksong (import depuis le wiki, images)
- [x] Mode hardcore (tous les personnages, même les plus obscurs)
- [x] Mode Silhouette (Hollow Knight & Silksong)
- [ ] Clash Royale dans le mode Classique (valide que le moteur est vraiment générique)
- [ ] Modes Citation, Image, Carte, Quiz
- [ ] Autres univers : Outer Wilds, Clair Obscur, MCU, Game of Thrones, Harry Potter
- [ ] Plus tard : comptes, classements, version anglaise

## Droits

Site de fan non officiel et sans but commercial. Les univers, noms et images appartiennent à leurs ayants droit (Team Cherry, Supercell, etc.).
