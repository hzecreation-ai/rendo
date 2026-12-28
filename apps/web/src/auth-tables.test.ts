import { Prisma } from "@rdv/db";
import { getAuthTables } from "better-auth/db";
import { emailOTP } from "better-auth/plugins/email-otp";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { twoFactor } from "better-auth/plugins/two-factor";
import { describe, expect, it } from "vitest";

// Ticket 002, CA1 : les tables de connexion du schéma Prisma (`packages/db/prisma/schema.prisma`)
// doivent contenir tout ce que Better Auth attend pour notre configuration : base, plugins
// « code par e-mail » et « numéro de téléphone », fournisseur Google (ADR 005) ; plugin « double vérification » pour
// l'administration (ADR 010 ; tables du ticket 059-b, plugin branché au 059-g).
// Si le ticket de connexion (008, 027-a) ajoute un plugin, l'ajouter ici aussi : ce test dira alors
// quels champs manquent, à ajouter par une nouvelle migration.
const authTables = getAuthTables({
  plugins: [
    emailOTP({ sendVerificationOTP: async () => {} }),
    phoneNumber({ sendOTP: async () => {} }),
    twoFactor({ allowPasswordless: true }),
  ],
  socialProviders: { google: { clientId: "test", clientSecret: "test" } },
});

/** Colonnes de chaque modèle Prisma de connexion, d'après le client généré. */
const prismaColumns: Record<string, string[]> = {
  user: Object.values(Prisma.UserScalarFieldEnum),
  session: Object.values(Prisma.SessionScalarFieldEnum),
  account: Object.values(Prisma.AccountScalarFieldEnum),
  verification: Object.values(Prisma.VerificationScalarFieldEnum),
  twoFactor: Object.values(Prisma.TwoFactorScalarFieldEnum),
};

describe("tables de connexion Better Auth", () => {
  it("Better Auth n'attend que les cinq tables prévues", () => {
    expect(
      Object.values(authTables)
        .map((table) => table.modelName)
        .sort(),
    ).toEqual(Object.keys(prismaColumns).sort());
  });

  it.each(Object.entries(authTables))("la table « %s » a tous les champs attendus", (_key, table) => {
    const expected = Object.entries(table.fields).map(([name, field]) => field.fieldName ?? name);
    const columns = prismaColumns[table.modelName] ?? [];
    expect(expected.filter((name) => !columns.includes(name))).toEqual([]);
    expect(columns).toContain("id");
  });

  it("le plugin « numéro de téléphone » est bien pris en compte", () => {
    expect(prismaColumns.user).toEqual(expect.arrayContaining(["phoneNumber", "phoneNumberVerified"]));
  });

  it("le plugin « double vérification » est bien pris en compte, et la table n'a rien de plus que lui", () => {
    expect(prismaColumns.user).toContain("twoFactorEnabled");
    const expected = Object.keys(authTables.twoFactor?.fields ?? {});
    expect(expected.length).toBeGreaterThan(0);
    expect([...(prismaColumns.twoFactor ?? [])].sort()).toEqual([...expected, "id"].sort());
  });

  it("la session garde la date du second facteur, champ propre à Rendo (ADR 010, partie 4)", () => {
    expect(prismaColumns.session).toContain("adminVerifiedAt");
    expect(Object.keys(authTables.session?.fields ?? {})).not.toContain("adminVerifiedAt");
  });
});
