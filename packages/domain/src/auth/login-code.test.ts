import { describe, expect, it } from "vitest";
import {
  EMAIL_ADDRESS_MAX_LENGTH,
  LOGIN_CODE_LENGTH,
  LOGIN_CODE_MAX_ATTEMPTS,
  LOGIN_CODE_VALIDITY_MIN,
  checkEmailAddress,
  isCompleteLoginCode,
  normalizeEmailAddress,
  normalizeLoginCode,
} from "./login-code";

describe("code de connexion du professionnel", () => {
  it("garde les valeurs de l'ADR 005 : 6 chiffres, 5 minutes, 3 essais", () => {
    expect([LOGIN_CODE_LENGTH, LOGIN_CODE_VALIDITY_MIN, LOGIN_CODE_MAX_ATTEMPTS]).toEqual([6, 5, 3]);
  });

  it.each([
    ["482915", "482915"],
    ["482 915", "482915"],
    ["482-915", "482915"],
    [" 482 915 ", "482915"],
    ["482–915", "482915"],
    ["٤٨٢٩١٥", "482915"],
    ["۴۸۲۹۱۵", "482915"],
  ])("normalise « %s » en %s", (raw, expected) => {
    expect(normalizeLoginCode(raw)).toBe(expected);
  });

  it("garde les lettres : le code est alors incomplet, jamais deviné", () => {
    expect(normalizeLoginCode("48a915")).toBe("48a915");
    expect(isCompleteLoginCode("48a915")).toBe(false);
  });

  it.each([
    ["482915", true],
    ["48291", false],
    ["4829150", false],
    ["", false],
  ])("« %s » complet : %s", (code, expected) => {
    expect(isCompleteLoginCode(code)).toBe(expected);
  });
});

describe("adresse e-mail saisie", () => {
  it("est gardée sans espace et en minuscules", () => {
    expect(normalizeEmailAddress("  Nadia.Tazi@Example.COM ")).toBe("nadia.tazi@example.com");
  });

  it.each([
    ["", "EMPTY"],
    ["   ", "EMPTY"],
    ["nadia", "INVALID"],
    ["nadia@", "INVALID"],
    ["nadia@example", "INVALID"],
    ["@example.com", "INVALID"],
    ["nadia tazi@example.com", "INVALID"],
    ["nadia@@example.com", "INVALID"],
    ["nadia@example..com", "INVALID"],
    ["nadia@example.com", "VALID"],
    [" Nadia.Tazi+rdv@mail.example.ma ", "VALID"],
  ])("« %s » : %s", (raw, expected) => {
    expect(checkEmailAddress(raw)).toBe(expected);
  });

  it("accepte une adresse très longue jusqu'à la limite, la refuse au-delà", () => {
    const domain = "@example.com";
    const atLimit = `${"a".repeat(EMAIL_ADDRESS_MAX_LENGTH - domain.length)}${domain}`;
    expect(checkEmailAddress(atLimit)).toBe("VALID");
    expect(checkEmailAddress(`a${atLimit}`)).toBe("INVALID");
  });
});
