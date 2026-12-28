import type { Metadata } from "next";
import { ADMIN_TEXTS } from "../../../../../admin/admin-texts";
import { VerificationPanel } from "../../../../../admin/verification-panel";
import { verificationModeOf } from "../../../../../admin/verification-state";
import { readAdminSettings } from "../../../../../server/admin-config";
import { requireAdminAccount } from "../../../../../server/admin-guard";
import { AdminFrame } from "../admin-frame";
import { confirmSetupAction, startSetupAction, verifyCodeAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  await requireAdminAccount();
  return { title: ADMIN_TEXTS.pageTitle.verification, robots: { index: false, follow: false } };
}

/**
 * Écran A1 « Code de vérification » (ticket 059-k ; maquette validée le 2026-12-28) : code de l'application ou code de
 * secours ; mise en place du second facteur quand l'hébergeur la permet. Montré même si un code récent existe : une
 * action qui écrit peut en redemander un.
 */
export default async function AdminVerificationPage() {
  const { secondFactor } = await requireAdminAccount();
  const { isSetupAllowed } = readAdminSettings();
  const { shared, code, setup, backupCodes } = ADMIN_TEXTS;
  return (
    <AdminFrame>
      <VerificationPanel
        mode={verificationModeOf({ isSecondFactorActive: secondFactor === "ACTIVE", isSetupAllowed })}
        isSetupAllowed={isSetupAllowed}
        texts={{ shared, code, setup, backupCodes }}
        verifyAction={verifyCodeAction}
        startSetupAction={startSetupAction}
        confirmSetupAction={confirmSetupAction}
      />
    </AdminFrame>
  );
}
