import {
  type VideoAccessRequest,
  type VideoAccessToken,
  type VideoRoom,
  type VideoService,
  type VideoServiceErrorKind,
  VIDEO_ROOM_MAX_PARTICIPANTS,
  VideoServiceError,
  assertValidAccessRequest,
  newVideoRoomName,
} from "./video-service";

export interface FakeVideoServiceOptions {
  /** Où écrire une ligne par action (par défaut : le journal du serveur). Jamais le jeton. */
  log?: (line: string) => void;
  /** Simule une erreur à chaque appel (tests du service injoignable). */
  failWith?: VideoServiceErrorKind;
  /** Horloge, remplaçable par les tests. */
  now?: () => Date;
}

/** Jeton rendu par le faux, gardé pour que les tests vérifient ce qui a été délivré. */
export interface FakeIssuedVideoToken extends VideoAccessToken {
  roomName: string;
  identity: string;
  displayName: string;
}

/** Adresse fictive rendue par le faux : aucun navigateur ne peut s'y connecter. */
export const FAKE_VIDEO_SERVER_URL = "wss://visio-factice.invalid";

const SIMULATED_ERRORS: Record<VideoServiceErrorKind, string> = {
  UNAVAILABLE: "Service de visio injoignable (simulation).",
  REJECTED: "Demande refusée par le service de visio (simulation).",
  ROOM_FULL: "Salle de visio pleine (simulation).",
};

/**
 * Faux service de visio (ticket 022-a, CA3) : rien ne part sur le réseau. Les salles et les personnes
 * présentes sont gardées en mémoire ; `join` et `leave` simulent ce que ferait le serveur LiveKit, y compris
 * le refus d'une troisième personne.
 */
export class FakeVideoService implements VideoService {
  readonly issuedTokens: FakeIssuedVideoToken[] = [];
  private readonly rooms = new Map<string, Set<string>>();
  private nextFailures: VideoServiceErrorKind[] = [];
  private sequence = 0;

  constructor(private readonly options: FakeVideoServiceOptions = {}) {}

  /** Fait échouer le prochain appel (un seul) avec cette erreur ; les appels s'empilent dans l'ordre. */
  failNextCallWith(kind: VideoServiceErrorKind): void {
    this.nextFailures.push(kind);
  }

  async createRoom(): Promise<VideoRoom> {
    this.throwSimulatedFailure();
    const name = newVideoRoomName();
    this.rooms.set(name, new Set());
    this.log(`[Visio factice] salle créée (${VIDEO_ROOM_MAX_PARTICIPANTS} personnes au plus)`);
    return { name, maxParticipants: VIDEO_ROOM_MAX_PARTICIPANTS };
  }

  async createAccessToken(request: VideoAccessRequest): Promise<VideoAccessToken> {
    const ttlSec = assertValidAccessRequest(request);
    this.throwSimulatedFailure();
    this.sequence += 1;
    const now = this.options.now?.() ?? new Date();
    const issued: FakeIssuedVideoToken = {
      token: `fake-video-token-${this.sequence}`,
      serverUrl: FAKE_VIDEO_SERVER_URL,
      expiresAt: new Date(now.getTime() + ttlSec * 1000),
      roomName: request.roomName,
      identity: request.identity,
      displayName: request.displayName,
    };
    this.issuedTokens.push(issued);
    this.log(`[Visio factice] jeton délivré à « ${request.identity} » pour ${ttlSec} s`);
    return { token: issued.token, serverUrl: issued.serverUrl, expiresAt: issued.expiresAt };
  }

  async listParticipantIdentities(roomName: string): Promise<string[]> {
    this.throwSimulatedFailure();
    return [...(this.rooms.get(roomName) ?? [])];
  }

  /**
   * Simule l'entrée d'une personne, comme le serveur LiveKit : la salle est créée si besoin ; une identité
   * déjà présente remplace sa connexion ; une troisième personne est refusée (`ROOM_FULL`).
   */
  join(roomName: string, identity: string): void {
    const participants = this.rooms.get(roomName) ?? new Set<string>();
    if (!participants.has(identity) && participants.size >= VIDEO_ROOM_MAX_PARTICIPANTS) {
      throw new VideoServiceError("ROOM_FULL", SIMULATED_ERRORS.ROOM_FULL);
    }
    participants.add(identity);
    this.rooms.set(roomName, participants);
  }

  /** Simule la sortie d'une personne ; la salle vide est fermée. */
  leave(roomName: string, identity: string): void {
    const participants = this.rooms.get(roomName);
    if (!participants) return;
    participants.delete(identity);
    if (participants.size === 0) this.rooms.delete(roomName);
  }

  /** Vrai si la salle existe encore (créée et pas encore fermée). */
  hasRoom(roomName: string): boolean {
    return this.rooms.has(roomName);
  }

  private throwSimulatedFailure(): void {
    const failure = this.nextFailures.shift() ?? this.options.failWith;
    if (failure) throw new VideoServiceError(failure, SIMULATED_ERRORS[failure]);
  }

  private log(line: string): void {
    (this.options.log ?? ((text: string) => console.info(text)))(line);
  }
}
