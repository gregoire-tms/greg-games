/** Ce dont tous les modes ont besoin pour qu'on puisse proposer une entité. */
export interface GuessEntity {
  /** Identifiant stable (ne jamais le changer : il sert au défi du jour et aux sauvegardes). */
  id: string;
  name: string;
  /** Autres noms acceptés dans la recherche (nom FR/EN, surnom…). */
  aliases?: readonly string[];
  /** Vignette optionnelle, chemin depuis /public (ex. "/universes/hollow-knight/hornet.png"). */
  image?: string;
  /** Personnage obscur, générique ou anonyme : n'apparaît qu'en mode hardcore. */
  hardcoreOnly?: boolean;
}
