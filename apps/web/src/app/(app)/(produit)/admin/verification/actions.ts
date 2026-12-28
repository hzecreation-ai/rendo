"use server";

import { getDb } from "@rdv/db";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ADMIN_HOME_PATH } from "../../../../../admin/admin-address";
import {
  type SecondFactorDependencies,
  type SecondFactorResult,
  type SecondFactorSetup,
  confirmSecondFactorSetup,
  startSecondFactorSetup,
  verifySecondFactor,
} from "../../../../../admin/second-factor-flow";
import type { AdminCodeState } from "../../../../../admin/verification-state";
import { getAuth } from "../../../../../auth/server";
import { sentText } from "../../../../../components/send-failure";
import { readAdminSettings } from "../../../../../server/admin-config";
import { requireAdminAccount } from "../../../../../server/admin-guard";
import { clientIpFrom } from "../../../../../server/client-ip";
import { rateLimitHashKey } from "../../../../../server/rate-limit";

/**
 * Actions de l'écran A1 (ticket 059-k). La garde passe en premier, et chaque fonction du second facteur revérifie le
 * compte. Rien de ce qui est secret n'est écrit au journal ni mis dans une adresse.
 */

async function secondFactorDependencies(): Promise<SecondFactorDependencies> {
  const requestHeaders = await headers();
  return {
    auth: getAuth(),
    db: getDb(),
    requestHeaders,
    settings: readAdminSettings(),
    clientIp: clientIpFrom(requestHeaders),
    rateLimitHashKey: rateLimitHashKey(process.env),
  };
}

/** Réponse à l'écran. Le code refusé est rendu pour être corrigé dans le champ ; il ne vaut rien. */
function toCodeState(result: SecondFactorResult, typed: string): AdminCodeState {
  if (result === "NOT_FOUND") notFound();
  switch (result) {
    case "VERIFIED":
      return { status: "VERIFIED", code: "" };
    // La situation n'est plus celle de l'écran (autre onglet, réglage retiré) : la page est relue.
    case "NOT_SET_UP":
    case "SETUP_NOT_ALLOWED":
      return { status: "CHANGED", code: "" };
    case "UNAVAILABLE":
      return { status: "FAILED", code: "" };
    default:
      return { status: result, code: typed };
  }
}

async function checkCode(formData: FormData): Promise<AdminCodeState> {
  const typed = sentText(formData, "code");
  const method = sentText(formData, "method") === "BACKUP" ? "BACKUP" : "APP";
  return toCodeState(
    await verifySecondFactor(await secondFactorDependencies(), { method, code: typed }),
    typed,
  );
}

/** Code de l'application ou code de secours : juste, il ouvre la liste. */
export async function verifyCodeAction(_: AdminCodeState, formData: FormData): Promise<AdminCodeState> {
  await requireAdminAccount();
  const state = await checkCode(formData);
  if (state.status === "VERIFIED") redirect(ADMIN_HOME_PATH);
  return state;
}

/** Même code, redemandé au milieu d'une action (ticket 059-m, CA10) : pas de renvoi, la saisie attend dans l'écran. */
export async function renewCodeAction(_: AdminCodeState, formData: FormData): Promise<AdminCodeState> {
  await requireAdminAccount();
  return checkCode(formData);
}

/** Commence la mise en place. La clé, le lien et les codes de secours ne sont que dans cette réponse. */
export async function startSetupAction(): Promise<SecondFactorSetup> {
  await requireAdminAccount();
  const setup = await startSecondFactorSetup(await secondFactorDependencies());
  if (setup.status === "NOT_FOUND") notFound();
  return setup;
}

/** Premier code de l'application. Pas de renvoi : l'écran montre alors les codes de secours, qu'il a déjà reçus. */
export async function confirmSetupAction(_: AdminCodeState, formData: FormData): Promise<AdminCodeState> {
  await requireAdminAccount();
  const typed = sentText(formData, "code");
  return toCodeState(await confirmSecondFactorSetup(await secondFactorDependencies(), typed), typed);
}
