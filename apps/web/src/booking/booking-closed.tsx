import { getTranslations } from "next-intl/server";
import { CalendarIcon } from "../components/ui/icons";
import { TEXT_MARKER, withElement } from "./booking-header";
import { ReturnAlert } from "./return-alert";

/**
 * C1 quand le professionnel ne prend pas de nouveau rendez-vous en ligne (ticket 059-i ; maquette
 * `c1-reservations-fermees.md`) : à la place des jours et des heures, sans aucune action. La même page dans tous les
 * cas ; la raison n'arrive pas jusqu'ici et ne doit jamais y être ajoutée : tout ce qui est rendu part au navigateur.
 *
 * `isReturn` : la fermeture est tombée pendant une réservation. L'erreur remplace la première phrase et reçoit le
 * focus ; `path` (l'adresse sans l'erreur) la fait disparaître au rechargement.
 */
export async function BookingClosed({
  displayName,
  isReturn,
  path,
}: {
  displayName: string;
  isReturn: boolean;
  path: string;
}) {
  const t = await getTranslations("booking");
  const withName = (key: "closed.text" | "error.closed") =>
    withElement(t(key, { name: TEXT_MARKER }), TEXT_MARKER, <bdi>{displayName}</bdi>);
  return (
    <div className="@container/closed pt-3 [overflow-wrap:anywhere] min-[56em]:pt-0">
      <div className="flex flex-col gap-4">
        {isReturn ? null : (
          // Décoratif : disparaît dans une colonne étroite, donc avec une police très grande.
          <span
            aria-hidden="true"
            className="grid size-[2.5em] place-items-center rounded-full bg-primary-soft text-[1.4em] text-primary-text @max-[15rem]/closed:hidden"
          >
            <CalendarIcon />
          </span>
        )}
        <h1 className="font-heading text-title leading-tight font-semibold">{t("closed.title")}</h1>
        {isReturn ? (
          <ReturnAlert pathAfterReload={path}>{withName("error.closed")}</ReturnAlert>
        ) : (
          <p>{withName("closed.text")}</p>
        )}
        <p>{t("closed.existing")}</p>
      </div>
    </div>
  );
}
