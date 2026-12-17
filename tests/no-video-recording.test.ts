import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 022-a, CA4 (ADR 003) : la visio n'est **jamais enregistrée**. Ce test échoue si le code du dépôt
// utilise une API d'enregistrement : le service « egress » de LiveKit (`EgressClient`, requêtes et sorties
// d'enregistrement, enregistrement automatique d'une salle), la permission d'enregistrer d'un jeton
// (`roomRecord`, participant `recorder`) ou l'enregistreur du navigateur (`MediaRecorder`).
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const SCANNED_DIRECTORIES = ["apps", "packages", "e2e"];
const SKIPPED_DIRECTORIES = new Set(["node_modules", ".next", "dist", "build", "generated", "test-results"]);
const SOURCE_FILE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

/** Usages interdits ; cherchés dans le code, hors commentaires. */
const RECORDING_API_PATTERNS: readonly RegExp[] = [
  // Tout nom de LiveKit qui contient « Egress » : EgressClient, RoomEgress, AutoTrackEgress, StartEgressRequest…
  /\b\w*Egress\w*\b/,
  // Option ou chemin « egress » : `egress: …` à la création d'une salle, `/twirp/livekit.Egress/…`.
  /\begress\s*\??\s*[:=]|["'`][^"'`]*\begress\b/i,
  // Permission d'enregistrer dans un jeton, participant enregistreur.
  /\broomRecord\s*:\s*true\b|\brecorder\s*:\s*true\b/,
  // Enregistreur du navigateur.
  /\bMediaRecorder\b/,
];

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRECTORIES.has(entry.name) ? [] : sourceFiles(fullPath);
    return SOURCE_FILE.test(entry.name) ? [fullPath] : [];
  });
}

/** Code sans ses commentaires (les commentaires peuvent parler d'enregistrement pour dire qu'il n'y en a pas). */
function withoutComments(content: string): string {
  return content
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/(^|[^:"'`])\/\/.*$/, "$1"))
    .join("\n");
}

/** Lignes du code qui utilisent une API d'enregistrement. */
export function recordingApiUses(content: string): string[] {
  return withoutComments(content)
    .split("\n")
    .filter((line) => RECORDING_API_PATTERNS.some((pattern) => pattern.test(line)))
    .map((line) => line.trim());
}

describe("aucun enregistrement de la visio (ADR 003)", () => {
  it("aucun fichier du dépôt n'utilise une API d'enregistrement", () => {
    const offenders = SCANNED_DIRECTORIES.flatMap((directory) =>
      sourceFiles(path.join(repositoryRoot, directory)),
    ).flatMap((file) =>
      recordingApiUses(readFileSync(file, "utf8")).map(
        (line) => `${path.relative(repositoryRoot, file).split(path.sep).join("/")} : ${line}`,
      ),
    );
    expect(offenders).toEqual([]);
  });

  describe("contre-épreuve : le détecteur voit bien ces usages", () => {
    it.each([
      ['import { EgressClient } from "livekit-server-sdk";'],
      ['import { RoomServiceClient, EgressClient as E } from "livekit-server-sdk";'],
      ["const client = new EgressClient(url, key, secret);"],
      ['import type { RoomCompositeOptions, EncodedFileOutput, RoomEgress } from "livekit-server-sdk";'],
      ["await rooms.createRoom({ name, maxParticipants: 2, egress: new RoomEgress({}) });"],
      ["const egress = await startRecording();"],
      ["await fetch(`${host}/twirp/livekit.Egress/StartRoomCompositeEgress`);"],
      ["token.addGrant({ roomJoin: true, roomRecord: true });"],
      ["token.addGrant({ roomJoin: true, recorder: true });"],
      ["new MediaRecorder(stream);"],
    ])("%s", (code) => {
      expect(recordingApiUses(code)).toEqual([code]);
    });
  });

  describe("contre-épreuve : pas de fausse alerte", () => {
    it.each([
      ["// Aucun enregistrement (egress) : ADR 003."],
      ["/* EgressClient n'est jamais importé. */"],
      ["token.addGrant({ roomJoin: true, roomRecord: false });"],
      ['const url = "https://docs.livekit.io/x"; // egress'],
      ["const regressionCount = 0;"],
    ])("%s", (code) => {
      expect(recordingApiUses(code)).toEqual([]);
    });
  });
});
