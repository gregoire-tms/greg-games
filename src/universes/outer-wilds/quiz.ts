import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";

/*
 * Mode Quiz — Outer Wilds (et son extension Echoes of the Eye).
 *
 * Le système solaire est petit : tout est écrit à la main, avec les noms de la
 * version française du jeu (Âtrebois, Cravité, Léviathe, Sombronces…), vérifiés
 * sur le Wiki Outer Wilds français.
 *
 * Les `id` des questions sont stables : « type:sujet ».
 */

/** Les astres du système, pour les mauvaises réponses. */
const ASTRES = [
  "Âtrebois",
  "La Rocaille",
  "La Sablière Rouge",
  "La Sablière Noire",
  "Cravité",
  "La Lanterne",
  "Léviathe",
  "Sombronces",
  "La Lune quantique",
  "L'Intrus",
];

const TRAVELERS = ["Chail", "Esker", "Riébeck", "Gabbro", "Feldspath", "Solanum"];
const HEARTHIANS = ["Ardoise", "Cornée", "Hal", "Gossan", "Mica", "Porph", "Arkose"];

/** Où campe chaque voyageur. */
const CAMPS: readonly { id: string; name: string; astre: string; place: string }[] = [
  { id: "chail", name: "Chail", astre: "La Sablière Rouge", place: "à son campement, au pôle nord de la Sablière Rouge" },
  { id: "esker", name: "Esker", astre: "La Rocaille", place: "à l'avant-poste lunaire de la Rocaille" },
  { id: "riebeck", name: "Riébeck", astre: "Cravité", place: "à la Croisée des chemins, sur Cravité" },
  { id: "gabbro", name: "Gabbro", astre: "Léviathe", place: "sur l'île de Gabbro, sur Léviathe" },
  { id: "feldspath", name: "Feldspath", astre: "Sombronces", place: "près du squelette de cœlacanthe, au fond de Sombronces" },
  { id: "solanum", name: "Solanum", astre: "La Lune quantique", place: "sur la Lune quantique, une fois arrivé à sa sixième position" },
];

function camps(): QuizQuestion[] {
  return CAMPS.map((c) => {
    const id = `camp:${c.id}`;
    return {
      id,
      prompt: `Où trouve-t-on ${c.name} ?`,
      answer: c.astre,
      wrong: pickWrong(ASTRES, [c.astre], id),
      explanation: `${c.name} se trouve ${c.place}.`,
    };
  });
}

/** Chaque voyageur joue d'un instrument : en se rapprochant, on les entend à l'Onduloscope. */
const INSTRUMENTS: readonly { id: string; prompt: string; answer: string }[] = [
  { id: "banjo", prompt: "Quel voyageur joue du banjo ?", answer: "Riébeck" },
  { id: "harmonica", prompt: "Quel voyageur joue de l'harmonica ?", answer: "Feldspath" },
  { id: "tambours", prompt: "Quel voyageur joue des tambours ?", answer: "Chail" },
  { id: "sifflement", prompt: "Quel voyageur siffle au lieu de jouer d'un instrument ?", answer: "Esker" },
];

function instruments(): QuizQuestion[] {
  return INSTRUMENTS.map((i) => {
    const id = `instrument:${i.id}`;
    return {
      id,
      prompt: i.prompt,
      answer: i.answer,
      wrong: pickWrong(TRAVELERS, [i.answer], id),
      explanation: "Chaque voyageur joue un air que l'on peut capter à l'Onduloscope.",
    };
  });
}

/** Répliques des personnages (version française du jeu). */
const QUOTES: readonly { id: string; quote: string; answer: string }[] = [
  {
    id: "gabbro",
    quote: "J'étais sur la plage de l'Île de la statue quand toute cette histoire de statue lumineuse m'est arrivée, au fait. La plage rêvée pour ce genre de trucs.",
    answer: "Gabbro",
  },
  {
    id: "feldspath",
    quote: "Tu es un peu trop jeune pour comprendre, mais servir de modèle à tout le monde, c'est une pression énorme. J'ai apprécié cette petite pause.",
    answer: "Feldspath",
  },
  {
    id: "chail",
    quote: "Ne le répète pas aux autres, mais des fois j'ai l'impression qu'à part moi, personne n'a d'intérêt pour la science.",
    answer: "Chail",
  },
  {
    id: "esker",
    quote: "Et quand le centre de contrôle oublie que je suis toujours là, ce qui arrive assez souvent, j'envoie mon petit guetteur au village.",
    answer: "Esker",
  },
  {
    id: "riebeck",
    quote: "Une race alien vivait dans notre système solaire bien avant que notre espèce ne voie le jour ! Comment pourrais-je ne pas vouloir découvrir leur civilisation ?",
    answer: "Riébeck",
  },
  {
    id: "solanum",
    quote: "Vous et moi n'avons que peu de choses en commun. Et pourtant, cette rencontre a quelque chose d'unique.",
    answer: "Solanum",
  },
  { id: "ardoise", quote: "Moi, mon truc, c'est les fusées et les guimauves.", answer: "Ardoise" },
  { id: "gossan", quote: "Ton anxiété, ça reste entre toi, moi et l'étendue infinie du vide spatial.", answer: "Gossan" },
];

function quotes(): QuizQuestion[] {
  const pool = [...TRAVELERS, ...HEARTHIANS];
  return QUOTES.map((q) => {
    const id = `replique:${q.id}`;
    return { id, prompt: "Qui dit cette réplique ?", quote: q.quote, answer: q.answer, wrong: pickWrong(pool, [q.answer], id) };
  });
}

/** Qui fait quoi au Village d'Âtrebois. */
const HEARTHIAN_FACTS: readonly { id: string; prompt: string; answer: string; explanation?: string }[] = [
  { id: "codes", prompt: "Qui détient les codes de lancement au début du jeu ?", answer: "Cornée", explanation: "Cornée tient le centre de contrôle et le musée de l'Observatoire." },
  { id: "vaisseaux", prompt: "Qui a construit les vaisseaux des Âtriens ?", answer: "Ardoise" },
  { id: "reveil", prompt: "Qui est le premier Âtrien à qui l'on parle en se réveillant ?", answer: "Ardoise" },
  { id: "traducteur", prompt: "Avec qui le protagoniste a-t-il construit son traducteur de nomaï ?", answer: "Hal" },
  { id: "apesanteur", prompt: "Qui apprend au protagoniste à se déplacer en apesanteur ?", answer: "Gossan", explanation: "On le trouve à l'entrée de la grotte antigrav." },
  { id: "vin", prompt: "Qui fabrique le fameux (et redouté) vin de sève ?", answer: "Porph" },
  { id: "cailloux", prompt: "Qui lance des cailloux sur la Matière Fantôme, près de la grotte antigrav ?", answer: "Arkose" },
  { id: "maquette", prompt: "Qui a construit une maquette de fusée avec l'aide d'Ardoise ?", answer: "Mica" },
];

function hearthians(): QuizQuestion[] {
  return HEARTHIAN_FACTS.map((f) => {
    const id = `village:${f.id}`;
    return { id, prompt: f.prompt, answer: f.answer, wrong: pickWrong(HEARTHIANS, [f.answer], id), explanation: f.explanation };
  });
}

const FACTS: QuizQuestion[] = [
  // La boucle
  { id: "fait:boucle", prompt: "Combien de temps dure une boucle avant que le Soleil n'explose ?", answer: "22 minutes", wrong: ["11 minutes", "33 minutes", "1 heure"] },
  {
    id: "fait:projet",
    prompt: "Que fait le Projet Sablière Noire ?",
    answer: "Il renvoie les souvenirs 22 minutes dans le passé",
    wrong: ["Il fait exploser le Soleil", "Il ouvre un trou noir vers l'Œil de l'Univers", "Il protège le système de la supernova"],
    explanation: "C'est lui qui crée la boucle temporelle : à chaque mort, le protagoniste se réveille au Village.",
  },
  { id: "fait:projet-lieu", prompt: "Où se cache le Projet Sablière Noire ?", answer: "Au cœur de la Sablière Noire", wrong: ["Au cœur de Léviathe", "Sur la Lune quantique", "Dans la Station solaire"] },
  {
    id: "fait:station-solaire",
    prompt: "Pourquoi les Nomaïs ont-ils construit la Station solaire ?",
    answer: "Pour faire exploser le Soleil",
    wrong: ["Pour observer l'Œil de l'Univers", "Pour étudier la Matière Fantôme", "Pour refroidir le Soleil"],
    explanation: "Il leur fallait l'énergie d'une supernova pour le Projet Sablière Noire. La station n'a jamais fonctionné.",
  },
  {
    id: "fait:lance-sonde",
    prompt: "Pourquoi les Nomaïs ont-ils construit le Lance-sonde orbital ?",
    answer: "Pour trouver l'Œil de l'Univers",
    wrong: ["Pour détruire L'Intrus", "Pour atteindre la Lune quantique", "Pour quitter le système solaire"],
  },
  { id: "fait:lance-sonde-orbite", prompt: "Autour de quelle planète tourne le Lance-sonde orbital ?", answer: "Léviathe", wrong: ["Âtrebois", "Cravité", "Sombronces"] },

  // Les Nomaïs
  { id: "fait:nomais", prompt: "Quel peuple disparu a laissé des ruines dans tout le système solaire ?", answer: "Les Nomaïs", wrong: ["Les Âtriens", "Les habitants de l'Étranger", "Les Cœlacanthes"] },
  { id: "fait:signal", prompt: "Quel signal les Nomaïs suivaient-ils en arrivant dans le système ?", answer: "Celui de l'Œil de l'Univers", wrong: ["Celui de la Lune quantique", "Celui du Soleil", "Celui de L'Intrus"] },
  { id: "fait:vaisseau", prompt: "Où s'est écrasé le Vaisseau des Nomaïs ?", answer: "Dans Sombronces", wrong: ["Sur Cravité", "Sur Léviathe", "Sur la Sablière Rouge"] },
  {
    id: "fait:extinction",
    prompt: "Qu'est-ce qui a tué les Nomaïs ?",
    answer: "La Matière Fantôme libérée par L'Intrus",
    wrong: ["La supernova", "Les cœlacanthes", "L'effondrement de Cravité"],
    explanation: "Le noyau de la comète a éclaté et répandu sa Matière Fantôme dans tout le système.",
  },
  { id: "fait:spirales", prompt: "Quelle forme ont les textes que les Nomaïs écrivaient sur les murs ?", answer: "Des spirales", wrong: ["Des lignes droites", "Des cercles concentriques", "Des colonnes"] },
  { id: "fait:solanum", prompt: "Quelle Nomaï le protagoniste peut-il rencontrer en vie ?", answer: "Solanum", wrong: ["Pye", "Poke", "Clary"] },

  // Les astres
  { id: "fait:planete-natale", prompt: "Comment s'appelle la planète natale du protagoniste ?", answer: "Âtrebois", wrong: ["Cravité", "Léviathe", "La Rocaille"] },
  { id: "fait:peuple", prompt: "Comment s'appelle le peuple du protagoniste ?", answer: "Les Âtriens", wrong: ["Les Nomaïs", "Les Voyageurs", "Les Sabliers"] },
  { id: "fait:rocaille", prompt: "Comment s'appelle la lune d'Âtrebois ?", answer: "La Rocaille", wrong: ["La Lanterne", "La Lune quantique", "L'Intrus"] },
  { id: "fait:lanterne", prompt: "Quelle lune volcanique bombarde Cravité de roches en fusion ?", answer: "La Lanterne", wrong: ["La Rocaille", "La Lune quantique", "La Sablière Noire"] },
  { id: "fait:cravite", prompt: "Quelle planète a une croûte fragile autour d'un trou noir ?", answer: "Cravité", wrong: ["Léviathe", "Sombronces", "Âtrebois"] },
  {
    id: "fait:trou-blanc",
    prompt: "Où ressort-on après être tombé dans le trou noir de Cravité ?",
    answer: "Près du trou blanc",
    wrong: ["Au cœur du Soleil", "Sur la Lune quantique", "Dans Sombronces"],
    explanation: "Une plateforme de distorsion de la Station du trou blanc permet de revenir sur Cravité.",
  },
  { id: "fait:leviathe", prompt: "Sur quelle planète d'immenses cyclones projettent-ils des îles dans le ciel ?", answer: "Léviathe", wrong: ["Cravité", "Âtrebois", "La Sablière Rouge"] },
  { id: "fait:meduses", prompt: "Quelles créatures nagent dans l'océan de Léviathe ?", answer: "Des méduses", wrong: ["Des cœlacanthes", "Des baleines", "Des pieuvres"] },
  { id: "fait:sombronces", prompt: "Quelle planète n'est plus qu'un enchevêtrement de ronces géantes ?", answer: "Sombronces", wrong: ["Léviathe", "Cravité", "La Sablière Noire"] },
  { id: "fait:sablieres", prompt: "Entre quelles planètes jumelles le sable s'écoule-t-il de l'une à l'autre ?", answer: "Les Sablières", wrong: ["Âtrebois et la Rocaille", "Cravité et la Lanterne", "Léviathe et Sombronces"] },
  { id: "fait:plus-proche", prompt: "Quelle planète est la plus proche du Soleil ?", answer: "Les Sablières", wrong: ["Âtrebois", "Cravité", "Léviathe"] },
  { id: "fait:intrus", prompt: "Qu'est-ce que L'Intrus ?", answer: "Une comète", wrong: ["Une lune", "Une station spatiale", "Un vaisseau nomaï"] },
  { id: "fait:coelacanthes", prompt: "Comment s'appellent les poissons géants qui rôdent dans Sombronces ?", answer: "Les cœlacanthes", wrong: ["Les méduses", "Les murènes", "Les requins"] },
  {
    id: "fait:coelacanthes-son",
    prompt: "Comment les cœlacanthes de Sombronces repèrent-ils leurs proies ?",
    answer: "Au bruit",
    wrong: ["À la lumière", "À la chaleur", "À l'odeur"],
    explanation: "Ils sont aveugles : mieux vaut couper les moteurs et se laisser dériver.",
  },

  // Le quantique
  { id: "fait:quantique", prompt: "Que fait un objet quantique tant qu'on le regarde ?", answer: "Il ne peut pas bouger", wrong: ["Il disparaît", "Il grossit", "Il devient invisible"] },
  { id: "fait:lune-positions", prompt: "Combien d'emplacements la Lune quantique peut-elle occuper ?", answer: "6", wrong: ["4", "5", "7"] },
  { id: "fait:lune-sixieme", prompt: "Quel est le sixième emplacement de la Lune quantique ?", answer: "L'Œil de l'Univers", wrong: ["La Station solaire", "L'Intrus", "La Rocaille"] },
  {
    id: "fait:oeil",
    prompt: "Que faut-il apporter au Vaisseau des Nomaïs pour rejoindre l'Œil de l'Univers ?",
    answer: "Le générateur de distorsion avancé",
    wrong: ["Une roche quantique", "Le traducteur de nomaï", "Les codes de lancement"],
    explanation: "Il se trouve au cœur du Projet Sablière Noire.",
  },

  // Les Âtriens et leur équipement
  { id: "fait:programme", prompt: "Comment s'appelle le programme spatial des Âtriens ?", answer: "Le Programme Odyssée", wrong: ["Le Programme Âtrebois", "Le Projet Sablière Noire", "Le Programme Voyageurs"] },
  { id: "fait:fondateur", prompt: "Lequel de ces Âtriens a fondé le Programme Odyssée ?", answer: "Gossan", wrong: ["Mica", "Porph", "Arkose"] },
  { id: "fait:guimauves", prompt: "Que font griller les Âtriens au feu de camp ?", answer: "Des guimauves", wrong: ["Des châtaignes", "Des saucisses", "Du pain"] },
  { id: "fait:onduloscope", prompt: "Quel outil capte les signaux dans tout le système solaire ?", answer: "L'Onduloscope", wrong: ["Le guetteur", "Le traducteur", "L'ordinateur de bord"] },
  { id: "fait:guetteur", prompt: "Sur les photos de quel appareil la Matière Fantôme devient-elle visible ?", answer: "Le guetteur", wrong: ["L'Onduloscope", "Le traducteur", "Le casque"] },
  { id: "fait:matiere-fantome", prompt: "Comment s'appelle la substance invisible et mortelle éparpillée dans le système ?", answer: "La Matière Fantôme", wrong: ["La Matière noire", "L'Antimatière", "La Sève noire"] },
  { id: "fait:astronautes", prompt: "Combien d'astronautes âtriens sont déjà dans l'espace au début du jeu ?", answer: "5", wrong: ["3", "4", "6"] },
  { id: "fait:disparu", prompt: "Quel voyageur a disparu depuis longtemps quand le jeu commence ?", answer: "Feldspath", wrong: ["Chail", "Esker", "Gabbro"] },
  { id: "fait:archeologue", prompt: "Quel voyageur est un archéologue passionné par les Nomaïs ?", answer: "Riébeck", wrong: ["Chail", "Gabbro", "Esker"] },
  {
    id: "fait:gabbro-boucle",
    prompt: "Quel autre voyageur sait, lui aussi, que le temps tourne en boucle ?",
    answer: "Gabbro",
    wrong: ["Chail", "Riébeck", "Esker"],
    explanation: "Comme le protagoniste, Gabbro a été lié à une statue nomaïe.",
  },
  { id: "fait:statue", prompt: "Pourquoi le protagoniste garde-t-il ses souvenirs d'une boucle à l'autre ?", answer: "Une statue nomaïe s'est liée à lui", wrong: ["Il a bu du vin de sève", "Il porte une roche quantique", "Le traducteur les enregistre"] },

  // Echoes of the Eye
  { id: "fait:etranger", prompt: "Qu'est-ce que l'Étranger ?", answer: "Un vaisseau en forme d'anneau", wrong: ["Une comète", "Une lune", "Une station nomaïe"] },
  { id: "fait:extension", prompt: "Dans quelle extension découvre-t-on l'Étranger ?", answer: "Echoes of the Eye", wrong: ["Shadows of the Sun", "Beyond the Bramble", "Echoes of the Void"] },
  { id: "fait:prisonnier", prompt: "Où le Prisonnier est-il enfermé ?", answer: "Dans le Coffre scellé", wrong: ["Dans la Station solaire", "Dans le Vaisseau des Nomaïs", "Dans le Projet Sablière Noire"] },
  {
    id: "fait:reves",
    prompt: "Où se trouvent la Crique Étoilée, la Forêt Nébuleuse et le Canyon Infini ?",
    answer: "Dans le monde des rêves de l'Étranger",
    wrong: ["Sur Léviathe", "Au fond de Sombronces", "Sous la croûte de Cravité"],
  },

  // Le jeu
  {
    id: "fait:studio",
    prompt: "Quel studio a développé Outer Wilds ?",
    answer: "Mobius Digital",
    wrong: ["Annapurna Interactive", "Team Cherry", "Sandfall Interactive"],
    explanation: "Annapurna Interactive en est l'éditeur.",
  },
  { id: "fait:sortie", prompt: "En quelle année Outer Wilds est-il sorti ?", answer: "2019", wrong: ["2016", "2018", "2021"] },
  { id: "fait:musique", prompt: "Qui a composé la musique d'Outer Wilds ?", answer: "Andrew Prahlow", wrong: ["Christopher Larkin", "Lena Raine", "Darren Korb"] },
  { id: "fait:createur", prompt: "Qui est à l'origine d'Outer Wilds, d'abord imaginé comme projet d'études ?", answer: "Alex Beachum", wrong: ["Ari Gibson", "Toby Fox", "Davey Wreden"] },
];

export const outerWildsQuiz: QuizConfig = {
  questions: [...camps(), ...instruments(), ...quotes(), ...hearthians(), ...FACTS],
};
