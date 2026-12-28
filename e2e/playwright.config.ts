import { generateKeyPairSync } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { CLOSED_PROXY, OWN_ADDRESSES, closedNetworkEnvironment } from "./tests/support/closed-network";

// Port propre aux tests de bout en bout (3000 reste libre pour `pnpm dev`).
// Changer E2E_PORT si plusieurs worktrees lancent leurs tests en même temps.
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

// Deuxième serveur (ticket 016-b ; ADR 008, point 6) : le même site construit, la même base, avec les interrupteurs
// à l'inverse de leur valeur par défaut : `AGENDA_VIEWS_VISIBLE` **éteint** (le défaut est allumé depuis le 016-c) et
// `REMINDERS_VISIBLE` **allumé** (ticket 018 ; le défaut est éteint, décision de l'architecte du 2026-12-16). Seuls
// les tests marqués `@views-off` (comportement du 016-a) ou `@reminders-on` (écran P6 avec l'aperçu du message
// d'annulation) y tournent, dans les projets « …-views-off » ; tous les autres restent sur le premier serveur.
// Ticket 022-c : ce deuxième serveur a aussi la visio **visible** (`VIDEO_VISIBLE`, éteint par défaut) et branchée
// sur le serveur LiveKit local (tests marqués `@video-on`) ; le premier serveur vérifie qu'elle reste cachée.
// Ticket 044 : il a aussi le lien de C3 vers C4 de la recette (`STAGING_MANAGE_LINK_VISIBLE`, éteint par défaut).
// Ticket 025 : il a aussi une empreinte d'appli Android fictive (`ANDROID_CERT_SHA256`, absente par défaut) pour
// `/.well-known/assetlinks.json` (tests marqués `@android-linked`) ; le premier serveur vérifie la réponse 404.
const viewsPort = port + 1;
const viewsBaseURL = `http://localhost:${viewsPort}`;
/** Empreinte fictive de l'appli Android, servie par le deuxième serveur (ticket 025). */
const ANDROID_TEST_FINGERPRINT =
  "AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89";
// Ticket 027-a : il a aussi le compte client **visible** (`CLIENT_ACCOUNT_VISIBLE`, éteint par défaut ; tests marqués
// `@client-account-on`) ; le premier serveur vérifie que `/connexion` répond 404.
const VIEWS_OFF_TAG = /@views-off|@reminders-on|@video-on|@android-linked|@client-account-on/;

// Ticket 040-a : troisième serveur, la preuve du numéro du professionnel **allumée** (`PRO_WHATSAPP_LOGIN_VISIBLE`,
// éteint par défaut ; tests marqués `@pro-whatsapp-on`), le reste comme le premier serveur. Quatrième serveur, le même
// avec le plafond général des codes atteint (tests marqués `@pro-codes-paused`) : sa propre clé d'empreinte des
// compteurs (`BETTER_AUTH_SECRET`), pour que le plafond rempli par un test ne gêne aucun autre serveur ; le test
// remplit ce compteur lui-même (`tests/helpers/codes-cap.ts`).
const PRO_WHATSAPP_TAG = /@pro-whatsapp-on/;
const CODES_PAUSED_TAG = /@pro-codes-paused/;
// Ticket 029-a : cinquième serveur, réglé **comme la future production** : tous les interrupteurs allumés ensemble
// (services faux, LiveKit local, garde de production jamais activée). Il a sa propre base : ses parcours lancent la
// vraie tâche planifiée, qui traite **tous** les messages dus et tous les comptes à effacer de la base ; sur la base
// commune, elle enverrait les rappels préparés par les autres tests. Chaque parcours porte la marque du ou des projets
// où il tourne (`@all-on:chromium-phone`…), posée par `allOn(…)` de `tests/helpers/all-on.ts` : la répartition des
// navigateurs, des formats et des langues est écrite dans `docs/tests.md`, partie 7.75, sans tests sautés.
const ALL_ON_TAG = /@all-on:/;
const OTHER_SERVER_TAGS = new RegExp(
  [VIEWS_OFF_TAG.source, PRO_WHATSAPP_TAG.source, CODES_PAUSED_TAG.source, ALL_ON_TAG.source].join("|"),
);
const allOnPort = port + 4;
const allOnBaseURL = `http://localhost:${allOnPort}`;
const proWhatsAppPort = port + 2;
const proWhatsAppBaseURL = `http://localhost:${proWhatsAppPort}`;
const codesPausedPort = port + 3;
const codesPausedBaseURL = `http://localhost:${codesPausedPort}`;
/** Clé d'empreinte du quatrième serveur (valeur de test, sans rien de secret ; lue par `helpers/codes-cap.ts`). */
const CODES_PAUSED_SECRET = "e2e-only-codes-paused-secret-not-used-anywhere-else-0123456789";
process.env.E2E_CODES_PAUSED_SECRET = CODES_PAUSED_SECRET;

// Serveur LiveKit local (docker-compose.yml, profil `livekit`, ticket 022-a ; service de la CI) : clés publiques
// du mode développement (`--dev`), pas des secrets. Adresse modifiable par E2E_LIVEKIT_URL.
const liveKitEnvironment = {
  LIVEKIT_MODE: "real",
  LIVEKIT_URL: process.env.E2E_LIVEKIT_URL ?? "ws://127.0.0.1:7880",
  LIVEKIT_API_KEY: "devkey",
  LIVEKIT_API_SECRET: "secret",
};

// Caméra et micro simulés de Chromium (mire et bip), pour les tests de la visio (ticket 022-c, CA7) ; la fenêtre
// d'autorisation est acceptée d'office (sans ce second réglage, Chromium sans fenêtre répond « non pris en charge »).
// Les refus sont simulés par les tests eux-mêmes (`tests/helpers/media.ts`). Le son et l'image vont au serveur
// LiveKit de la même machine : Chromium doit annoncer sa vraie adresse (et non un nom « .local » masqué) et accepter
// une connexion WebRTC vers sa propre machine. En CI, LiveKit annonce l'adresse de la machine (ci.yml).
const FAKE_MEDIA_ARGS = [
  "--use-fake-device-for-media-stream",
  "--use-fake-ui-for-media-stream",
  "--allow-loopback-in-peer-connection",
  "--disable-features=WebRtcHideLocalIpsWithMdns",
];

// Base des tests de bout en bout (ticket 008) : une base par port, sur le PostgreSQL local de docker-compose.yml
// (ou celui de la CI), migrée au lancement du site. Deux worktrees qui testent en même temps ne se gênent pas.
// Identifiants locaux du conteneur de développement : pas un secret.
const databaseUrl = process.env.E2E_DATABASE_URL || `postgresql://rdv:rdv@localhost:5433/rdv_e2e_${port}`;

// Base du cinquième serveur (ticket 029-a) : même serveur PostgreSQL, nom suivi de `_all_on`.
const allOnDatabaseUrl = (() => {
  const url = new URL(databaseUrl);
  url.pathname += "_all_on";
  return url.toString();
})();
process.env.E2E_ALL_ON_DATABASE_URL = allOnDatabaseUrl;

// Dossier où le faux service d'e-mail dépose le dernier e-mail de chaque adresse : les tests y lisent le code
// de connexion (`tests/helpers/pro-login.ts`). Hors du dépôt.
const outboxDirectory = path.join(tmpdir(), `rdv-e2e-outbox-${port}`);
process.env.E2E_OUTBOX_DIR = outboxDirectory;
// Lue par le test de la session glissante (`tests/session-glissante.spec.ts`), qui vieillit une session en base.
process.env.E2E_RESOLVED_DATABASE_URL = databaseUrl;

// Notifications au professionnel (ticket 024) : faux service (rien ne part sur le réseau), chaque notification
// déposée dans ce dossier, où les tests la lisent (`tests/helpers/push.ts`). Clés VAPID tirées au hasard à chaque
// lancement, jamais écrites nulle part : les vraies clés ne servent qu'en recette et en production.
const pushOutboxDirectory = path.join(tmpdir(), `rdv-e2e-push-${port}`);
process.env.E2E_PUSH_OUTBOX_DIR = pushOutboxDirectory;
const vapidKeys = (() => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  return {
    publicKey: publicKey.export({ format: "der", type: "spki" }).subarray(-65).toString("base64url"),
    privateKey: String(privateKey.export({ format: "jwk" }).d),
  };
})();

// Codes de connexion WhatsApp (ticket 027-a) : le faux client WhatsApp ajoute chaque message, code compris, au fichier
// du numéro dans ce dossier ; les tests y lisent le code (`tests/helpers/client-login.ts`). Hors du dépôt.
const whatsAppOutboxDirectory = path.join(tmpdir(), `rdv-e2e-whatsapp-${port}`);
process.env.E2E_WHATSAPP_OUTBOX_DIR = whatsAppOutboxDirectory;

// Ticket 027-f : clé du webhook WhatsApp des tests (valeur de test seulement, sans rien de secret) : les tests
// envoient des statuts de Meta signés avec elle (`tests/helpers/client-login.ts`, `sendWhatsAppStatus`).
const whatsAppAppSecret = "e2e-only-whatsapp-app-secret-not-used-anywhere-else";
process.env.E2E_WHATSAPP_APP_SECRET = whatsAppAppSecret;

// Clé des sessions et des empreintes (valeur de test, sans rien de secret). Lue aussi par la tâche planifiée des
// parcours (`tests/helpers/scheduled-pass.mjs`), qui a besoin de la même clé que le site (BUG-019).
const authSecret = "e2e-only-secret-value-not-used-anywhere-else-0123456789";
process.env.E2E_AUTH_SECRET = authSecret;

// Administration (ticket 059-k) : un administrateur par serveur, compte fictif. Premier serveur : aucun
// (`ADMIN_EMAIL` vide), l'administration n'existe pas. Deuxième : second facteur en place, abonnement pas ouvert.
// Troisième : second facteur absent et mise en place non permise. Quatrième : second facteur en place et abonnement
// ouvert ; les professionnels des autres tests, créés le jour même, y sont en essai. Cinquième : mise en place permise.
const adminEmails = {
  notOpen: "admin-avant-ouverture@example.com",
  closed: "admin-sans-mise-en-place@example.com",
  list: "admin-liste@example.com",
  setup: "admin-mise-en-place@example.com",
};
process.env.E2E_ADMIN_NOT_OPEN_EMAIL = adminEmails.notOpen;
process.env.E2E_ADMIN_CLOSED_EMAIL = adminEmails.closed;
process.env.E2E_ADMIN_LIST_EMAIL = adminEmails.list;
process.env.E2E_ADMIN_SETUP_EMAIL = adminEmails.setup;

// Ticket 059-i : réglages de l'abonnement. Absents partout, quoi que dise `.env.local`, sauf sur le quatrième (059-k) et le cinquième :
// ouvert, date et prix fictifs (centimes), pour prouver que les pages lisent bien ces réglages. Un compte créé par un
// test est en essai : rien ne change pour lui (`tests/helpers/subscription.ts` crée les autres cas).
const subscriptionNotOpen = {
  SUBSCRIPTION_STARTS_ON: "",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "",
  SUBSCRIPTION_INSTRUCTIONS_FR: "",
  SUBSCRIPTION_INSTRUCTIONS_AR: "",
};
const subscriptionOpen: typeof subscriptionNotOpen = {
  SUBSCRIPTION_STARTS_ON: "2026-01-01",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "100",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "1000",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "200",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "2000",
  SUBSCRIPTION_INSTRUCTIONS_FR: "Consignes fictives des tests",
  SUBSCRIPTION_INSTRUCTIONS_AR: "تعليمات وهمية للاختبارات",
};

/** Environnement des serveurs des tests. */
const serverEnvironment = {
  ...closedNetworkEnvironment,
  ...subscriptionNotOpen,
  ADMIN_EMAIL: "",
  ADMIN_SETUP_ALLOWED: "",
  // Pages d'exemple internes (ticket 007) : absentes en production, montrées seulement aux tests.
  ENABLE_SAMPLE_PAGES: "1",
  DATABASE_URL: databaseUrl,
  // Connexion du ticket 008.
  BETTER_AUTH_SECRET: authSecret,
  BETTER_AUTH_URL: baseURL,
  // Ticket 012-a : le site choisit son service d'e-mail par ce réglage ; toujours le faux ici, quoi que dise `.env.local`.
  EMAIL_MODE: "fake",
  FAKE_EMAIL_OUTBOX_DIR: outboxDirectory,
  // Adresse publique du site (ticket 011, CA3 : le lien de l'écran P4 en est tiré) : celle du site des tests.
  // La page de présentation, rendue à l'avance au moment du build, n'en dépend pas.
  SITE_URL: baseURL,
  // Adresse de contact des pages /suppression-compte (ticket 036) et « Confidentialité » (ticket 037) : fictive.
  CONTACT_EMAIL: "contact@example.invalid",
  // Nom du responsable de la page « Confidentialité » (ticket 037) : fictif, jamais une vraie valeur. Pas de
  // récépissé CNDP : la ligne doit être absente.
  PRIVACY_CONTROLLER_NAME: "Exemple SARL",
  // Ticket 025 : aucune empreinte d'appli Android sur le premier serveur (même si `.env.local` en a une) :
  // `/.well-known/assetlinks.json` y répond 404.
  ANDROID_CERT_SHA256: "",
  PUSH_MODE: "fake",
  VAPID_PUBLIC_KEY: vapidKeys.publicKey,
  VAPID_PRIVATE_KEY: vapidKeys.privateKey,
  FAKE_PUSH_OUTBOX_DIR: pushOutboxDirectory,
  // Ticket 027-y : le site choisit son client WhatsApp par ce réglage ; toujours le faux ici, quoi que dise `.env.local`.
  WHATSAPP_MODE: "fake",
  FAKE_WHATSAPP_OUTBOX_DIR: whatsAppOutboxDirectory,
  WHATSAPP_APP_SECRET: whatsAppAppSecret,
  // Plafond général des codes WhatsApp (ticket 027-a) : compteur commun à toute la base des tests, qui garde ses
  // compteurs d'un lancement à l'autre. Relevé ici pour que les tests ne se bloquent pas entre eux ; la règle des
  // 50 par jour est vérifiée par les tests unitaires et d'intégration.
  WA_AUTH_DAILY_CAP: "100000",
  // Compte client caché sur le premier serveur, quoi que dise `.env.local` (valeur par défaut de la fiche 027).
  CLIENT_ACCOUNT_VISIBLE: "false",
  // Preuve du numéro du professionnel éteinte, quoi que dise `.env.local` (valeur par défaut de la fiche 040).
  PRO_WHATSAPP_LOGIN_VISIBLE: "false",
  // Ticket 013 : clés Google **factices** (aucun projet Google derrière) : le bouton « Continuer avec Google » est
  // présent sur tous les serveurs ; les tests interceptent la page de Google (`page.route`), rien ne part. Le cas
  // « sans clés » est couvert par les tests unitaires (`auth/google.test.ts`).
  GOOGLE_CLIENT_ID: "e2e-not-a-real-client",
  GOOGLE_CLIENT_SECRET: "e2e-not-a-real-secret",
};

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    // Vaut aussi pour les contextes ouverts par les tests (`browser.newContext`) : `tests/reseau-ferme.spec.ts`.
    proxy: { server: CLOSED_PROXY, bypass: OWN_ADDRESSES },
    trace: "retain-on-failure",
    // Service worker du site (ticket 023, ADR 009) : bloqué par défaut. Playwright ne voit pas les requêtes qu'un
    // service worker relaie (`page.route` et `setOffline` des autres tests ne s'appliqueraient plus aux navigations).
    // Il est permis, et vérifié, dans `site-installable.spec.ts` (`test.use({ serviceWorkers: "allow" })`).
    serviceWorkers: "block",
  },
  // Formats téléphone et ordinateur, moteurs de Chrome (Android) et de Safari (iPhone) : architecture, partie 11.
  projects: [
    { name: "chromium-phone", use: { ...devices["Pixel 7"] }, grepInvert: OTHER_SERVER_TAGS },
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] }, grepInvert: OTHER_SERVER_TAGS },
    { name: "webkit-phone", use: { ...devices["iPhone 15"] }, grepInvert: OTHER_SERVER_TAGS },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"] }, grepInvert: OTHER_SERVER_TAGS },
    // Interrupteur des affichages de l'agenda éteint, interrupteur des messages allumé (deuxième serveur).
    ...(
      [
        ["chromium-phone", "Pixel 7"],
        ["chromium-desktop", "Desktop Chrome"],
        ["webkit-phone", "iPhone 15"],
        ["webkit-desktop", "Desktop Safari"],
      ] as const
    ).map(([name, device]) => ({
      name: `${name}-views-off`,
      use: {
        ...devices[device],
        baseURL: viewsBaseURL,
        ...(name.startsWith("chromium") ? { launchOptions: { args: FAKE_MEDIA_ARGS } } : {}),
      },
      grep: VIEWS_OFF_TAG,
    })),
    // Ticket 040-a : preuve du numéro allumée (troisième serveur), plafond général atteint (quatrième).
    ...(
      [
        ["chromium-phone", "Pixel 7"],
        ["chromium-desktop", "Desktop Chrome"],
        ["webkit-phone", "iPhone 15"],
        ["webkit-desktop", "Desktop Safari"],
      ] as const
    ).flatMap(([name, device]) => [
      {
        name: `${name}-pro-whatsapp`,
        use: { ...devices[device], baseURL: proWhatsAppBaseURL },
        grep: PRO_WHATSAPP_TAG,
      },
      {
        name: `${name}-codes-paused`,
        use: { ...devices[device], baseURL: codesPausedBaseURL },
        grep: CODES_PAUSED_TAG,
      },
      // Ticket 029-a : tous les interrupteurs allumés (cinquième serveur), caméra et micro simulés dans Chromium.
      {
        name: `${name}-all-on`,
        use: {
          ...devices[device],
          baseURL: allOnBaseURL,
          ...(name.startsWith("chromium") ? { launchOptions: { args: FAKE_MEDIA_ARGS } } : {}),
        },
        grep: new RegExp(`${ALL_ON_TAG.source}${name}(?![\\w-])`),
      },
    ]),
  ],
  // Le site construit (`next build`, fait par `pnpm test:e2e`) est servi en mode production, après avoir
  // appliqué les migrations sur la base des tests (créée au besoin par Prisma) et chargé le jeu de démonstration
  // (trois professionnels fictifs, un par thème, ticket 032-b, CA6 : leurs pages `/demo-salma`, `/demo-karim`,
  // `/demo-yasmine`). Chargé une fois, avant les tests : aucun test ne le recharge.
  webServer: [
    {
      command: `pnpm --filter @rdv/db db:deploy && pnpm --filter @rdv/db db:seed && pnpm --filter @rdv/web start --port ${port}`,
      url: baseURL,
      env: serverEnvironment,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      // Affichages éteints, messages et visio allumés ; base déjà migrée et jeu de démonstration déjà chargé par le premier.
      command: `pnpm --filter @rdv/web start --port ${viewsPort}`,
      url: viewsBaseURL,
      env: {
        ...serverEnvironment,
        BETTER_AUTH_URL: viewsBaseURL,
        SITE_URL: viewsBaseURL,
        ADMIN_EMAIL: adminEmails.notOpen,
        AGENDA_VIEWS_VISIBLE: "false",
        REMINDERS_VISIBLE: "true",
        VIDEO_VISIBLE: "true",
        // Ticket 044 : lien de C3 vers C4, réservé à la recette (hors Render et hors rendo.ma : autorisé ici).
        STAGING_MANAGE_LINK_VISIBLE: "true",
        // Ticket 027-a : compte client visible (écran C6 `/connexion`).
        CLIENT_ACCOUNT_VISIBLE: "true",
        // Ticket 025 : empreinte fictive (une empreinte est publique ; celle-ci ne correspond à aucune clé).
        ANDROID_CERT_SHA256: ANDROID_TEST_FINGERPRINT,
        ...liveKitEnvironment,
      },
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      // Ticket 040-a : preuve du numéro du professionnel allumée.
      command: `pnpm --filter @rdv/web start --port ${proWhatsAppPort}`,
      url: proWhatsAppBaseURL,
      env: {
        ...serverEnvironment,
        BETTER_AUTH_URL: proWhatsAppBaseURL,
        SITE_URL: proWhatsAppBaseURL,
        ADMIN_EMAIL: adminEmails.closed,
        PRO_WHATSAPP_LOGIN_VISIBLE: "true",
        // Ticket 040-b : compte client visible aussi (C6), pour vérifier qu'un compte ouvert par son numéro sur C6
        // n'atteint que P2 quand l'entrée du professionnel par WhatsApp est allumée.
        CLIENT_ACCOUNT_VISIBLE: "true",
      },
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      // Ticket 040-a, CA7 bis : preuve allumée, plafond général de 1 (compteurs à part, remplis par le test).
      command: `pnpm --filter @rdv/web start --port ${codesPausedPort}`,
      url: codesPausedBaseURL,
      env: {
        ...serverEnvironment,
        BETTER_AUTH_URL: codesPausedBaseURL,
        SITE_URL: codesPausedBaseURL,
        ...subscriptionOpen,
        ADMIN_EMAIL: adminEmails.list,
        BETTER_AUTH_SECRET: CODES_PAUSED_SECRET,
        PRO_WHATSAPP_LOGIN_VISIBLE: "true",
        WA_AUTH_DAILY_CAP: "1",
      },
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      // Ticket 029-a, CA1 : tous les interrupteurs allumés, comme la future production ; sa propre base, migrée ici.
      command: `pnpm --filter @rdv/db db:deploy && pnpm --filter @rdv/web start --port ${allOnPort}`,
      url: allOnBaseURL,
      env: {
        ...serverEnvironment,
        DATABASE_URL: allOnDatabaseUrl,
        BETTER_AUTH_URL: allOnBaseURL,
        SITE_URL: allOnBaseURL,
        ADMIN_EMAIL: adminEmails.setup,
        ADMIN_SETUP_ALLOWED: "true",
        AGENDA_VIEWS_VISIBLE: "true",
        REMINDERS_VISIBLE: "true",
        VIDEO_VISIBLE: "true",
        CLIENT_ACCOUNT_VISIBLE: "true",
        PRO_WHATSAPP_LOGIN_VISIBLE: "true",
        ...subscriptionOpen,
        // Réglages interdits en production (`FORBIDDEN_SETTINGS`) : éteints ici aussi, quoi que dise `.env.local`.
        STAGING_MANAGE_LINK_VISIBLE: "",
        ENABLE_SAMPLE_PAGES: "",
        ANDROID_CERT_SHA256: ANDROID_TEST_FINGERPRINT,
        // Garde de production jamais activée, quoi que dise `.env.local` : les services sont faux.
        SEARCH_INDEXING: "",
        ...liveKitEnvironment,
      },
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
  ],
});
