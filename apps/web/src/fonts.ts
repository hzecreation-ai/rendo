import { Cairo } from "next/font/google";

/**
 * Police du thème A « Argile » (ADR 007) : téléchargée à la construction du site et servie par notre site
 * (aucune requête vers Google), sans préchargement, texte affiché tout de suite avec la police du téléphone
 * puis remplacé (`swap`). Latin et arabe, deux graisses. Exposée dans `--font-cairo` ; le jeu de valeurs du
 * thème (`styles/themes/clay.css`) la branche sur `--font-body`. Les polices des thèmes B et C : ticket 032-a.
 */
export const cairo = Cairo({
  subsets: ["latin", "arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  variable: "--font-cairo",
});
