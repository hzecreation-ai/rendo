import { notFound, redirect } from "next/navigation";
import { describe, expect, it } from "vitest";
import { catchSendFailure, sentText } from "./send-failure";

// BUG-011 : une coupure du réseau pendant l'envoi d'un formulaire devient l'état d'échec du formulaire, au lieu
// d'une erreur levée vers la page d'erreur (en anglais avant la correction).

interface State {
  error: "failed" | null;
  sent?: string;
}

const failed = (_previous: State, formData: FormData): State => ({
  error: "failed",
  sent: sentText(formData, "name"),
});

function form(entries: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(entries)) formData.set(name, value);
  return formData;
}

/** Erreur levée par une fonction de Next.js qui ne rend jamais la main (`redirect`, `notFound`). */
function thrownBy(fn: () => never): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("aucune erreur levée");
}

describe("catchSendFailure (BUG-011)", () => {
  it("rend l'état de l'action quand l'envoi aboutit", async () => {
    const action = catchSendFailure<State>(async () => ({ error: null }), failed);
    await expect(action({ error: null }, form({ name: "Salma" }))).resolves.toEqual({ error: null });
  });

  it("coupure du réseau (« Failed to fetch ») : état d'échec, avec ce qui a été envoyé", async () => {
    const action = catchSendFailure<State>(async () => {
      throw new TypeError("Failed to fetch");
    }, failed);
    await expect(action({ error: null }, form({ name: "Salma" }))).resolves.toEqual({
      error: "failed",
      sent: "Salma",
    });
  });

  it("réponse illisible du serveur : état d'échec aussi", async () => {
    const action = catchSendFailure<State>(async () => {
      throw new Error("An unexpected response was received from the server.");
    }, failed);
    await expect(action({ error: null }, form({}))).resolves.toEqual({ error: "failed", sent: "" });
  });

  it("une redirection de l'action est relancée telle quelle (la navigation continue)", async () => {
    const redirection = thrownBy(() => redirect("/pro/rendez-vous/1?issue=done"));
    const action = catchSendFailure<State>(async () => {
      throw redirection;
    }, failed);
    await expect(action({ error: null }, form({}))).rejects.toBe(redirection);
  });

  it("« introuvable » est relancé tel quel", async () => {
    const missing = thrownBy(() => notFound());
    const action = catchSendFailure<State>(async () => {
      throw missing;
    }, failed);
    await expect(action({ error: null }, form({}))).rejects.toBe(missing);
  });
});

describe("sentText", () => {
  it("texte envoyé, ou chaîne vide pour un champ absent", () => {
    const formData = form({ name: "Salma" });
    expect(sentText(formData, "name")).toBe("Salma");
    expect(sentText(formData, "phone")).toBe("");
  });
});
