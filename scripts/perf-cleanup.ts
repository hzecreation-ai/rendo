// Nettoyage de `pnpm perf` (ticket 029-c) : ne défait que ce que la commande a lancé ou créé, une seule fois chacun.

export type CleanupStack = {
  /** Enregistre une étape à défaire. Renvoie de quoi la retirer, une fois défaite en cours de route. */
  add: (label: string, run: () => Promise<unknown>) => () => void;
  /** Défait tout, de la dernière étape à la première. Un second appel attend le même nettoyage. */
  runAll: (onError: (label: string, error: unknown) => void) => Promise<void>;
};

export function createCleanupStack(): CleanupStack {
  type Step = { label: string; run: () => Promise<unknown> };
  const steps: Step[] = [];
  let running: Promise<void> | undefined;

  return {
    add(label, run) {
      const step: Step = { label, run };
      steps.push(step);
      return () => {
        const index = steps.indexOf(step);
        if (index !== -1) steps.splice(index, 1);
      };
    },
    runAll(onError) {
      running ??= (async () => {
        // Pile vidée une étape à la fois : après un Ctrl+C, la mesure en cours peut encore en ajouter ou en retirer.
        for (let step = steps.pop(); step; step = steps.pop()) {
          try {
            await step.run();
          } catch (error) {
            onError(step.label, error);
          }
        }
      })();
      return running;
    },
  };
}
