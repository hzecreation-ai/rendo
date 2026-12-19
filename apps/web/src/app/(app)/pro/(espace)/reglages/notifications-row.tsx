"use client";

import { BellIcon } from "../../../../../components/ui/icons";
import { pushRowStateOf, type PushRowState } from "../../../../../push/push-device-state";
import { usePushDevice } from "../../../../../push/use-push-device-state";
import { SettingsRow } from "./settings-row";

/**
 * Ligne « Notifications » des Réglages (ticket 024 ; maquette `notifications.md`, partie 2.1, critère 1), dans le
 * groupe « Préférences », sous « Langue ». Sa valeur dit l'état **sur cet appareil**, calculé par le navigateur
 * (le serveur ne sait pas quel appareil est en main) ; avant ce calcul, et sans JavaScript, la ligne n'affiche que
 * « Notifications ». Un appui ouvre l'écran « Notifications ». Lire l'état ne pose aucune question au navigateur.
 */
export function NotificationsRow({
  href,
  label,
  states,
}: {
  href: string;
  label: string;
  /** `proSettings.notifications.state.*`. */
  states: Record<PushRowState, string>;
}) {
  const { reading } = usePushDevice();
  const value = reading ? states[pushRowStateOf(reading.state)] : undefined;
  return <SettingsRow href={href} Icon={BellIcon} label={label} value={value} />;
}
