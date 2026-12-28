"use client";

import { useIsOnline } from "./browser-state";
import { Message } from "./ui/message";

/** « Vous semblez hors ligne… », tant que l'appareil n'a pas de réseau ; rien sinon. */
export function OfflineNotice({ text }: { text: string }) {
  return useIsOnline() ? null : <Message variant="offline">{text}</Message>;
}
