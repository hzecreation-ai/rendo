import { describe, expect, it } from "vitest";
import type { DbClient } from "./client";
import { findProfessionalBySlug } from "./public-lookups";

// Ticket 032-b (revue QA) : une adresse qui ne peut pas être un lien n'interroge pas la base.
describe("findProfessionalBySlug sans base", () => {
  it("refuse avant toute requête ce qui n'a pas la forme d'un lien", async () => {
    const queried: string[] = [];
    const db = {
      professional: {
        findUnique: async (args: { where: { slug: string } }) => {
          queried.push(args.where.slug);
          return null;
        },
      },
    } as unknown as DbClient;
    for (const text of ["favicon.ico", "robots.txt", "Demo-Salma", "", "x".repeat(101), "نادية"]) {
      expect(await findProfessionalBySlug(db, text), text).toBeNull();
    }
    expect(queried).toEqual([]);
    await findProfessionalBySlug(db, "demo-salma");
    expect(queried).toEqual(["demo-salma"]);
  });
});
