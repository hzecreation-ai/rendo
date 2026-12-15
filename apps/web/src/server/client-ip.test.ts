import { describe, expect, it } from "vitest";
import { clientIpFrom } from "./client-ip";

describe("adresse IP du navigateur", () => {
  it.each([
    [{ "x-forwarded-for": "203.0.113.7" }, "203.0.113.7"],
    // Une adresse écrite par le navigateur lui-même ne remplace pas celle ajoutée par le relais (à la fin).
    [{ "x-forwarded-for": "1.2.3.4, 203.0.113.7" }, "203.0.113.7"],
    [{ "x-forwarded-for": " 2001:db8::1 " }, "2001:db8::1"],
    [{ "x-forwarded-for": "203.0.113.7, " }, "203.0.113.7"],
    [{ "x-real-ip": "198.51.100.2" }, "198.51.100.2"],
    [{}, "unknown"],
  ])("%o → %s", (values, expected) => {
    expect(clientIpFrom(new Headers(values))).toBe(expected);
  });
});
