import { AlertIcon, CheckIcon } from "../components/ui/icons";

/**
 * Choix entre deux valeurs (maquette, `.seg`) : jamais présélectionné par l'écran lui-même. Le choix fait porte une coche
 * en plus de sa couleur. À l'étroit, police agrandie comprise, les choix passent l'un sous l'autre : les
 * arrondis sont fixes (une pilule sur une ligne), sinon le choix fait dépasserait des coins du cadre.
 */
export function ChoiceField({
  name,
  legend,
  choices,
  value,
  error,
  onChoose,
}: {
  name: string;
  legend: string;
  choices: readonly { value: string; label: string }[];
  /** Choix rendu par le serveur ; vide : aucun. */
  value: string;
  error: string | undefined;
  onChoose?: () => void;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset
      role="radiogroup"
      aria-required="true"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className="@container/choice flex min-w-0 flex-col"
    >
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div
        className={`flex gap-0.5 rounded-[1.75rem] border-[1.5px] bg-surface p-0.5 @max-[15rem]/choice:flex-col @max-[15em]/choice:flex-col ${error ? "border-danger" : "border-border-input"}`}
      >
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="group relative flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[1.5rem] px-3 py-1 text-center leading-tight font-semibold has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              defaultChecked={choice.value === value}
              onChange={onChoose}
              className="absolute inset-0 m-0 cursor-pointer opacity-0"
            />
            <CheckIcon className="hidden group-has-checked:block" />
            {choice.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-message font-semibold text-danger">
          <AlertIcon className="mt-[0.15em]" />
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  );
}
