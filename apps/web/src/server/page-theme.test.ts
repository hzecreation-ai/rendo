import { describe, expect, it } from "vitest";
import { type PageThemeLookups, type ThemedProfessional, resolvePageTheme } from "./page-theme";

// Ticket 032-b, CA1 et CA3 : le jeu de chaque page, cas par cas (lectures simulées ; la base : *.int.test.ts).
const pro = (theme: string, deletionRequestedAt: Date | null = null): ThemedProfessional => ({
  theme,
  deletionRequestedAt,
});

function lookups(found: {
  byUser?: ThemedProfessional | null;
  bySlug?: ThemedProfessional | null;
  byAccessLink?: ThemedProfessional | null;
  byClientAccount?: ThemedProfessional | null;
}): PageThemeLookups & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async professionalOfUser(userId) {
      calls.push(`user:${userId}`);
      return found.byUser ?? null;
    },
    async professionalOfSlug(slug) {
      calls.push(`slug:${slug}`);
      return found.bySlug ?? null;
    },
    async professionalOfAccessLink(token, purpose) {
      calls.push(`link:${purpose}`);
      return found.byAccessLink ?? null;
    },
    async professionalOfClientAccountAppointment(userId, appointmentId) {
      calls.push(`account:${userId}:${appointmentId}`);
      return found.byClientAccount ?? null;
    },
  };
}

describe("jeu d'une page du produit", () => {
  it("identité du produit, sans rien lire", async () => {
    const reads = lookups({ byUser: pro("INK") });
    expect(await resolvePageTheme({ kind: "product" }, reads)).toBe("brand");
    expect(reads.calls).toEqual([]);
  });
});

describe("jeu de l'espace du professionnel", () => {
  it.each([
    ["CLAY", "clay"],
    ["NIGHT_SAFFRON", "night-saffron"],
    ["INK", "ink"],
  ])("thème %s enregistré → jeu « %s »", async (theme, expected) => {
    const reads = lookups({ byUser: pro(theme) });
    expect(await resolvePageTheme({ kind: "pro-space", userId: "u1" }, reads)).toBe(expected);
    expect(reads.calls).toEqual(["user:u1"]);
  });

  it("nouveau compte, profil pas encore rempli (P2) : thème A « Argile » (CA4)", async () => {
    expect(await resolvePageTheme({ kind: "pro-space", userId: "u1" }, lookups({}))).toBe("clay");
  });

  it("valeur illisible : thème A « Argile », jamais l'identité du produit", async () => {
    for (const theme of ["", "BRAND", "brand", "clay", "ROUGE"]) {
      expect(
        await resolvePageTheme({ kind: "pro-space", userId: "u1" }, lookups({ byUser: pro(theme) })),
      ).toBe("clay");
    }
  });
});

describe("jeu des pages du lien (/{slug})", () => {
  it("thème du professionnel du lien", async () => {
    const reads = lookups({ bySlug: pro("NIGHT_SAFFRON") });
    expect(await resolvePageTheme({ kind: "booking-link", slug: "demo-karim" }, reads)).toBe("night-saffron");
    expect(reads.calls).toEqual(["slug:demo-karim"]);
  });

  it("lien inconnu : identité du produit, aucun thème révélé (CA3)", async () => {
    expect(await resolvePageTheme({ kind: "booking-link", slug: "inconnu" }, lookups({}))).toBe("brand");
  });

  it("professionnel en cours de suppression : identité du produit", async () => {
    const reads = lookups({ bySlug: pro("INK", new Date("2027-01-01T00:00:00Z")) });
    expect(await resolvePageTheme({ kind: "booking-link", slug: "demo-yasmine" }, reads)).toBe("brand");
  });
});

describe("jeu des pages d'un lien personnel (/rdv/{jeton}, /visio/{jeton})", () => {
  it.each(["MANAGE", "JOIN_VIDEO"] as const)(
    "%s : thème du professionnel du rendez-vous",
    async (purpose) => {
      const reads = lookups({ byAccessLink: pro("INK") });
      expect(await resolvePageTheme({ kind: "appointment-link", token: "t", purpose }, reads)).toBe("ink");
      expect(reads.calls).toEqual([`link:${purpose}`]);
    },
  );

  it("jeton invalide ou expiré : identité du produit (CA3)", async () => {
    expect(
      await resolvePageTheme({ kind: "appointment-link", token: "t", purpose: "MANAGE" }, lookups({})),
    ).toBe("brand");
  });

  it("professionnel en cours de suppression : identité du produit", async () => {
    const reads = lookups({ byAccessLink: pro("NIGHT_SAFFRON", new Date("2027-01-01T00:00:00Z")) });
    expect(await resolvePageTheme({ kind: "appointment-link", token: "t", purpose: "MANAGE" }, reads)).toBe(
      "brand",
    );
  });
});

describe("jeu de C4 ouvert depuis « Mes rendez-vous » (/mes-rendez-vous/{id}, ticket 027-b)", () => {
  const area = { kind: "client-account-appointment", userId: "u1", appointmentId: "a1" } as const;

  it.each([
    ["CLAY", "clay"],
    ["NIGHT_SAFFRON", "night-saffron"],
    ["INK", "ink"],
  ])("thème %s du professionnel du rendez-vous → jeu « %s »", async (theme, expected) => {
    const reads = lookups({ byClientAccount: pro(theme) });
    expect(await resolvePageTheme(area, reads)).toBe(expected);
    expect(reads.calls).toEqual(["account:u1:a1"]);
  });

  it("rendez-vous introuvable pour ce compte : identité du produit", async () => {
    expect(await resolvePageTheme(area, lookups({ byUser: pro("INK") }))).toBe("brand");
  });
});
