import { describe, expect, it } from "vitest";
import { groupSetupKey, toCodeSendFailed, verificationModeOf } from "./verification-state";

describe("écran A1 (CA1)", () => {
  it.each([
    [true, true, "CODE"],
    [true, false, "CODE"],
    [false, true, "SETUP"],
    [false, false, "SETUP_NOT_ALLOWED"],
  ] as const)(
    "second facteur actif %s, mise en place permise %s : %s",
    (isSecondFactorActive, isSetupAllowed, mode) => {
      expect(verificationModeOf({ isSecondFactorActive, isSetupAllowed })).toBe(mode);
    },
  );

  it("clé par groupes de quatre, sans rien perdre", () => {
    expect(groupSetupKey("AAAABBBBCC")).toBe("AAAA BBBB CC");
    expect(groupSetupKey("")).toBe("");
  });

  it("envoi qui n'aboutit pas : la saisie reste", () => {
    const formData = new FormData();
    formData.set("code", "12");
    expect(toCodeSendFailed({ status: "IDLE", code: "" }, formData)).toEqual({
      status: "FAILED",
      code: "12",
    });
    expect(toCodeSendFailed({ status: "IDLE", code: "" }, new FormData())).toEqual({
      status: "FAILED",
      code: "",
    });
  });
});
