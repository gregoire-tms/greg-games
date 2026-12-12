# Greg Games

Des mini-jeux quotidiens sur des univers qu'on aime : Hollow Knight, Clash Royale, Outer Wilds, Clair Obscur, MCU, Game of Thrones, Harry Potter…

Chaque univers propose plusieurs modes (Classique, Zoom, Citation, Carte, Quiz), avec un **défi du jour** identique pour tout le monde et un mode **illimité**.

> Pour l'instant, seul **Hollow Knight** est ouvert : les autres univers restent dans le code (et dans les tests) mais sont affichés « Bientôt » et leurs pages renvoient une 404. Pour en rouvrir un, ajoute son `id` à `OPEN_UNIVERSES` dans `src/universes/index.ts`.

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
│   ├── [universe]/[mode]/    Page d'un jeu
│   └── api/auth/             Connexion avec Discord (le seul code serveur)
├── modes/
│   ├── index.ts              Liste des modes (Classique, Zoom, Citation…)
│   ├── shared/               Commun à tous les modes : défi du jour / illimité, hardcore, stats, partage, recherche
│   ├── classic/              Mode Classique (générique)
│   ├── zoom/                 Mode Zoom (générique)
│   ├── citation/             Modes Citation (qui a dit ça ?) et Description (générique)
│   ├── carte/                Mode Carte, façon GeoGuessr (générique)
│   └── quiz/                 Mode Quiz, questions à choix multiples (générique)
├── universes/
│   ├── index.ts              Registre des univers (nom, couleur, modes dispo)
│   ├── hollow-knight/        Données de chaque univers
│   └── clash-royale/
├── themes/                   Ambiance propre à un univers : polices, fond animé, ornements, musique
├── components/               En-tête : bouton de musique, connexion
└── lib/                      Défi du jour, sauvegarde locale, session…
```

- **Défi du jour** : calculé à partir de la date (heure de Paris), sans serveur. Les réponses ne se répètent pas avant que tout le jeu de données soit passé.
- **Sauvegarde** : la progression et les séries sont dans le navigateur du joueur (`localStorage`).
- **Thème Hollow Knight** : polices Cinzel et EB Garamond, fond animé (brume, particules de lumière), couleurs et ornements propres (`src/themes/`). La musique d'ambiance est **originale**, générée en direct par le navigateur (Web Audio, `src/themes/hollow-knight/music.ts`) : rien ne vient de la bande originale du jeu. Elle est coupée par défaut ; le bouton est dans l'en-tête.

## Connexion avec Discord

Le bouton « Se connecter avec Discord » n'apparaît que si ces variables d'environnement sont définies (sur Vercel : *Settings → Environment Variables*, puis redéployer ; en local : `.env.local`, jamais commité) :

| Variable                | Valeur                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `DISCORD_CLIENT_ID`     | *Client ID* de l'application, sur [discord.com/developers/applications](https://discord.com/developers/applications) → OAuth2 |
| `DISCORD_CLIENT_SECRET` | *Client Secret*, même page                                                                     |
| `AUTH_SECRET`           | Une longue chaîne aléatoire (32 caractères minimum) qui signe les sessions : `openssl rand -base64 32` |
| `AUTH_URL` (facultatif) | L'adresse du site (ex. `https://mon-site.vercel.app`), si elle diffère de celle de la requête     |

Dans l'application Discord, onglet OAuth2 → *Redirects*, ajoute `https://<adresse du site>/api/auth/discord/callback` (et `http://localhost:3000/api/auth/discord/callback` pour le développement). Seul le scope `identify` est demandé (pseudo et avatar, pas l'e-mail).

Pas de base de données : le profil Discord est gardé dans un cookie signé (`gg_session`, 30 jours, voir `src/lib/session.ts`). Pour des classements, il faudra ajouter une base où enregistrer les scores, avec l'identifiant Discord comme clé.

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
- `public/universes/hollow-knight/images/` : pour le mode Zoom, fabriqué par le script (avec `sharp`) à partir de l'image principale de chaque page : recadrée sur le personnage, avec un point de départ du zoom choisi sur une zone détaillée (stocké dans `wiki.json`). Le nom du fichier est illisible pour ne pas dévoiler la réponse.

**Mode hardcore** : le script range chaque personnage en « connu » ou « hardcore » (champ `hardcore` de `wiki.json`, avec la raison). Tous les boss et les PNJ marchands, voyageurs, de quête et maîtres du clou sont en mode normal ; les PNJ « divers », les pèlerins, les personnages génériques ou anonymes et ceux du mode Âme d'acier sont réservés au mode hardcore. Pour corriger un classement : `hardcore: false` (ou `true`) dans `overrides.ts`. Chaque mode a son propre défi du jour et ses propres stats.

**Mode Carte** (Hallownest et Pharloom) : sur le wiki, beaucoup de pages montrent une capture d'écran d'un endroit et un extrait de la carte du jeu où il est entouré en rouge. Un second script prend la carte complète sans les cercles (Hallownest : reconstituée à partir des cartes entières ; Pharloom : la carte propre du wiki), retrouve chaque extrait sur la carte (corrélation d'images avec `sharp`, voir `scripts/lib/maplocate.ts`) et en déduit la position de chaque capture. On joue sur la carte de Hollow Knight, celle de Silksong, ou les deux mélangées (il faut alors aussi choisir la bonne carte). On choisit d'abord sa carte ; la capture s'affiche en grand, la carte en petit dans le coin, qui s'agrandit quand on passe dessus (ou qu'on la touche). Chaque lieu a un temps limité (15 secondes, voir `ROUND_SECONDS` dans `src/modes/carte/score.ts`) : à la fin, le repère posé est validé tout seul.

```bash
npm run carte:hollow-knight               # les deux cartes : carte.json, carte-silksong.json + les images de public/universes/hollow-knight/
npm run carte:hollow-knight -- --game ss  # seulement Pharloom (hk : seulement Hallownest)
```

- `src/universes/hollow-knight/carte.json` et `carte-silksong.json` : générés par le script, ne pas modifier à la main.
- `src/universes/hollow-knight/carte.ts` : les captures à écarter (mal placées, trop difficiles…).
- Les téléchargements et les positions calculées sont en cache dans `node_modules/.cache/` : relancer le script est rapide.

**Mode Citation** : les répliques viennent du wiki français ([fr.hollowknight.wiki](https://fr.hollowknight.wiki)), celles qui contiennent le nom du personnage sont écartées.

```bash
npm run citations:hollow-knight   # met à jour citations.json
```

**Mode Quiz** : `src/universes/hollow-knight/quiz.ts` fabrique les questions à partir des données des autres modes (qui est-ce, qui a dit ça, zones, marchands, contenus) et ajoute quelques questions écrites à la main.

Le script affiche à la fin les personnages sans zone, sans image ou au genre inconnu. Quand le wiki ne donne pas le genre, il est deviné à partir des pronoms (`"genderSource": "pronoms"` dans `wiki.json`) : à relire.

**Clash Royale** : les cartes viennent du [Clash Royale Wiki](https://clashroyale.fandom.com) (coût, rareté, type, arène, année de sortie ; ce que la carte cible est lu dans l'introduction de sa page). Les noms français officiels et les images des cartes viennent de [RoyaleAPI](https://github.com/RoyaleAPI) (`cr-api-data`, `cr-api-assets`).

```bash
npm run wiki:clash-royale              # met à jour cards.json + les images de public/universes/clash-royale/
npm run wiki:clash-royale -- --full    # télécharge aussi les images en grand (lourdes)
npm run wiki:clash-royale -- --offline # sans réseau : refait textes et images à partir du cache
```

- `src/universes/clash-royale/cards.json` : généré par le script, ne pas modifier à la main.
- `src/universes/clash-royale/overrides.ts` : les corrections (cibles des cartes à plusieurs unités, cartes exclues, noms français probables des cartes récentes acceptés dans la recherche).
- Les images sont en cache dans `node_modules/.cache/` ; si le téléchargement échoue (serveur lent), relancer le script complète les images manquantes. Le mode Zoom de Clash Royale n'apparaît qu'une fois au moins 20 images importées.
- Les cartes sorties après fin 2023 n'ont pas encore de nom français connu : elles s'affichent en anglais (le script les liste).
- **Mode Description** : la description officielle de chaque carte dans le jeu, où les mots de son nom sont masqués (« Le […] de […] est… », voir `src/modes/citation/redact.ts`). Même moteur que le mode Citation ; les indices (type, rareté, élixir) arrivent dès le premier essai raté puisqu'il n'y a qu'un texte.

**Harry Potter** : les personnages viennent du [Wiki Harry Potter](https://harrypotter.fandom.com/fr) en français (infobox : genre, sang, affiliations, première apparition, mort, interprète, patronus, famille). Le wiki compte plus de 2 500 personnages, surtout tirés des jeux vidéo : le script part d'une liste choisie à la main (`CHARACTERS` dans `scripts/harry-potter.ts`, plus `MINOR` pour le mode hardcore).

```bash
npm run wiki:harry-potter               # met à jour characters.json (reprend où il s'était arrêté si le réseau coupe)
npm run wiki:harry-potter -- --refresh  # relit toutes les pages
```

- `src/universes/harry-potter/characters.json` : généré par le script, ne pas modifier à la main.
- `src/universes/harry-potter/overrides.ts` : les corrections (maison, espèce, groupes, nom affiché…). Le script liste à la fin ce qu'il n'a pas su lire.
- **Mode Description** : les premières phrases de la page du personnage, nom masqué, de la dernière (la moins évidente) à la première.
- Pas d'images : le serveur d'images des wikis Fandom refuse les téléchargements automatiques. Le mode Zoom attendra une autre source.

**Game of Thrones** : les personnages de la série viennent du [Wiki Game of Thrones](https://gameofthrones.fandom.com/fr) en français. Seule l'introduction de chaque page est lue (infobox et catégories : allégeances, région, statut, saisons, nombre d'épisodes, acteur, religion). Le mode Citation reprend la réplique mise en exergue en tête de la page, seulement quand c'est le personnage lui-même qui la prononce (78 personnages).

```bash
npm run wiki:game-of-thrones               # met à jour characters.json (reprend où il s'était arrêté si le réseau coupe)
npm run wiki:game-of-thrones -- --offline  # sans réseau, à partir du cache
```

- `src/universes/game-of-thrones/characters.json` : généré par le script, ne pas modifier à la main.
- `src/universes/game-of-thrones/overrides.ts` : les corrections. Les personnages vus dans au moins 8 épisodes sont en mode normal, ceux d'au moins 2 en hardcore ; `known: true` remonte un personnage culte en mode normal (Robert, Viserys, Oberyn…).
- **Mode Description** : comme pour Harry Potter, sans les phrases qui parlent de la série elle-même (saisons, acteur).

**MCU** : les personnages viennent du [Wiki Univers Cinématographique Marvel](https://marvel-cinematic-universe.fandom.com/fr) en français (introduction des pages : espèce, genre, groupes, statut, films, acteur). Seuls ceux qui apparaissent vraiment dans un film sont gardés ; deux films ou plus pour le mode normal.

```bash
npm run wiki:mcu               # met à jour characters.json (reprend où il s'était arrêté si le réseau coupe)
npm run wiki:mcu -- --offline  # sans réseau, à partir du cache
```

- `src/universes/mcu/characters.json` : généré par le script, ne pas modifier à la main.
- `src/universes/mcu/overrides.ts` : les corrections.
- **À chaque nouveau film** : l'ajouter avec sa date de sortie dans `FILMS` (`scripts/mcu.ts`), puis relancer le script (les films pas encore sortis sont ignorés).

**Clair Obscur : Expedition 33** : les Nevrons et boss viennent du [Clair Obscur Wiki](https://clair-obscur.fandom.com) anglais (le seul à avoir une page par ennemi : faiblesses, résistances, zones), les noms des zones et les Pictos du [Wiki Clair Obscur](https://clair-obscur.fandom.com/fr) français.

```bash
npm run wiki:clair-obscur               # met à jour nevrons.json et pictos.json
npm run wiki:clair-obscur -- --offline  # sans réseau, à partir du cache
```

- `src/universes/clair-obscur/overrides.ts` : les corrections, dont les noms français des Nevrons qui ont un nom anglais sur le wiki (« Chromatic X » devient automatiquement « X chromatique »).
- **Mode Description** : on devine le Picto d'après son effet.
- Une zone anglaise sans nom français est signalée par le script : l'ajouter dans `ZONES_FR` (`scripts/clair-obscur.ts`).

**Outer Wilds** : le système solaire est petit, donc le Quiz est écrit à la main dans `src/universes/outer-wilds/quiz.ts`, avec les noms de la version française (Âtrebois, Cravité, Léviathe…) vérifiés sur le [Wiki Outer Wilds](https://outer-wilds.fandom.com/fr) français. Pas de mode Classique pour l'instant : les villageois d'Âtrebois auraient tous les mêmes attributs.

- **Mode Description** : deviner un lieu (planète, station, lieu de l'Étranger…) d'après les premières phrases de sa page sur le wiki français. `npm run wiki:outer-wilds` met à jour `places.json` ; la liste des lieux est dans `scripts/outer-wilds.ts`.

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
- [x] Mode Zoom (Hollow Knight & Silksong)
- [x] Clash Royale : Classique, Description, Quiz, Zoom (valide que les modes sont vraiment génériques)
- [x] Mode Carte (Hallownest)
- [x] Pharloom dans le mode Carte, au choix avec Hallownest ou mélangés, et un temps limité par lieu
- [x] Mode Citation (répliques du wiki français)
- [x] Mode Quiz (questions fabriquées à partir des données + culture générale)
- [x] Répliques de Silksong dans le mode Citation (celles du wiki français)
- [x] Harry Potter : Classique, Description, Quiz
- [x] Game of Thrones : Classique, Description, Quiz, Citation
- [x] MCU : Classique, Description, Quiz
- [x] Outer Wilds : Description (lieux), Quiz
- [x] Clair Obscur : Classique (Nevrons), Description (Pictos), Quiz
- [ ] Plus de modes : Citation (Clair Obscur, Outer Wilds), Zoom (dès qu'on a des images)
- [x] Identité visuelle et musique d'ambiance pour Hollow Knight
- [x] Connexion avec Discord
- [ ] Plus tard : classements (base de données), version anglaise

## Droits

Site de fan non officiel et sans but commercial. Les univers, noms et images appartiennent à leurs ayants droit (Team Cherry, Supercell, etc.).
