// Horloge arrêtée des captures du Play Store (ticket 026-b, CA4), chargée par `NODE_OPTIONS=--require` : `Date` rend
// toujours l'instant de `PLAY_STORE_CLOCK` dans le site (`next start`) et le jeu de démonstration (`seed.mjs`), donc les
// mêmes jours et les mêmes heures à chaque lancement. Sans effet dans les autres processus (Playwright, pnpm, Prisma) ;
// les minuteries et l'horloge de PostgreSQL ne changent pas. Jamais utilisé par `pnpm test:e2e`, la CI ni le produit.
const FROZEN_PROGRAMS =
  /[\\/]next[\\/]dist[\\/]bin[\\/]next$|[\\/]packages[\\/]db[\\/]scripts[\\/]seed\.mjs$/;
const instant = Date.parse(process.env.PLAY_STORE_CLOCK ?? "");

if (FROZEN_PROGRAMS.test(process.argv[1] ?? "") && !Number.isNaN(instant)) {
  const RealDate = Date;
  // Une fonction et non une sous-classe : une sous-classe empêche `next.config.ts` de se charger (docs/tests.md, 1.2).
  const FixedDate = function Date(...args) {
    if (!new.target) return new RealDate(instant).toString();
    return args.length === 0 ? new RealDate(instant) : new RealDate(...args);
  };
  FixedDate.prototype = RealDate.prototype;
  FixedDate.now = () => instant;
  FixedDate.UTC = RealDate.UTC;
  FixedDate.parse = RealDate.parse;
  globalThis.Date = FixedDate;
}
