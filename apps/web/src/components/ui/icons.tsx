import type { SVGProps } from "react";

/**
 * Icônes communes à tous les thèmes (themes.md, partie 2) : trait de 1,75 px, bouts arrondis, grille de 24 px,
 * couleur du texte autour. Toujours décoratives : le sens est porté par le texte à côté.
 */
function Icon({ children, className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`size-[1.25em] shrink-0 ${className ?? ""}`}
      {...props}
    >
      {children}
    </svg>
  );
}

export function AlertIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </Icon>
  );
}

export function InfoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.5v.01" />
    </Icon>
  );
}

export function SuccessIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.7 2.7L16 9.8" />
    </Icon>
  );
}

/** Réseau coupé (maquette P1, état « hors ligne »). */
export function OfflineIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4-2.4M14.5 10.6A10 10 0 0 1 19 13M2 9.5a15 15 0 0 1 4.5-2.8M11 5.6A15 15 0 0 1 22 9.5M12 20v.01" />
    </Icon>
  );
}

/** Enveloppe (bouton « Recevoir un code par e-mail »). */
export function MailIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3.5 7l8.5 6.5L20.5 7" />
    </Icon>
  );
}

/** Lien à partager (page de présentation, ticket 033). */
export function LinkIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2" />
    </Icon>
  );
}

/** Message avec une coche : le rappel sur WhatsApp, à confirmer (ticket 033). */
export function MessageCheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4.5 18.5l1.2-3.6A7.5 7.5 0 1 1 9 18.1z" />
      <path d="M9 11.5l2 2 4-4" />
    </Icon>
  );
}

/** Caméra : rendez-vous en visio. */
export function VideoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="3" y="6.5" width="12.5" height="11" rx="2.5" />
      <path d="M15.5 10.5l5-3v9l-5-3z" />
    </Icon>
  );
}

/** Repère de lieu : rendez-vous sur place. */
export function PinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </Icon>
  );
}

/** Horloge : durée d'un rendez-vous (écran C1, ticket 014). */
export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </Icon>
  );
}

/** Personne : le client. */
export function PersonIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5" />
    </Icon>
  );
}

/** Agenda. */
export function CalendarIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </Icon>
  );
}

/** Calendrier coché : l'abonnement (maquette P12 ; une carte bancaire ferait croire qu'on paie ici). */
export function CalendarCheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4M9 15l2.2 2.2L15.5 13" />
    </Icon>
  );
}

/** Liste : historique des rendez-vous. */
export function ListIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <circle cx="4.5" cy="6.5" r="1" />
      <circle cx="4.5" cy="12" r="1" />
      <circle cx="4.5" cy="17.5" r="1" />
    </Icon>
  );
}

/** Globe : les langues. */
export function GlobeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z" />
    </Icon>
  );
}

/** Œil barré : « vos clients ne le voient pas » (numéro WhatsApp, maquette P2). */
export function EyeOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 8.8 4.3 10 6-.5.8-1.6 2.2-3.2 3.5M6.5 7.5C4.5 8.8 2.9 10.8 2 12c1.2 1.7 5 6 10 6 1.5 0 2.9-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Icon>
  );
}

/** Coche : case cochée (écran P3, ticket 010). */
export function CheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  );
}

/** Plus : ajouter (« Ajouter une plage »). */
export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

/** Corbeille : retirer. */
export function TrashIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />
    </Icon>
  );
}

/** Flèche de retour ; retournée en arabe par la classe `rtl:-scale-x-100` de qui l'utilise. */
export function BackIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  );
}

/** Bulle de discussion : « Partager sur WhatsApp » (maquette P4 ; pas de logo WhatsApp, règles de marque). */
export function ChatIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4.5 19.5l1.2-3.6A7.5 7.5 0 1 1 9 19.1z" />
      <path d="M9 10.5h6M9 13.5h4" />
    </Icon>
  );
}

/** Deux feuilles : « Copier le lien ». */
export function CopyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </Icon>
  );
}

/** Trois points reliés : le partage du téléphone (« Partager autrement »). */
export function ShareIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" />
    </Icon>
  );
}

/** Flèche « suite » ; retournée en arabe par la classe `rtl:-scale-x-100` de qui l'utilise. */
export function NextIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M9 5l7 7-7 7" />
    </Icon>
  );
}

/** Trois points : rendez-vous réservé, en attente de confirmation (statut « Réservé »). */
export function DotsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M6 12h.01M12 12h.01M18 12h.01" />
    </Icon>
  );
}

/** Croix : rendez-vous annulé. */
export function CrossIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Icon>
  );
}

/** Cloche : nouveau rendez-vous (encadré de l'agenda). */
export function BellIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </Icon>
  );
}

/** Cloche barrée : notifications bloquées ou impossibles (ticket 024). */
export function BellOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M6 16.5V11a6 6 0 0 1 9.2-5.1M18 11v5.5l1.5 2h-12M10 20.5a2 2 0 0 0 4 0M3 3l18 18" />
    </Icon>
  );
}

/** Trois traits : bouton « Menu » (petit écran, police agrandie). */
export function MenuIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icon>
  );
}

/** Caméra barrée : caméra coupée (écran C5, ticket 022-c). */
export function VideoOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M15.5 13.5v1.5a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 1 3 15V9a2.5 2.5 0 0 1 2.5-2.5h1M10 6.5h3a2.5 2.5 0 0 1 2.5 2.5v1.5l5-3v9l-1.5-.9M3 3l18 18" />
    </Icon>
  );
}

/** Micro (écran C5, ticket 022-c). */
export function MicIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </Icon>
  );
}

/** Micro barré : micro coupé (écran C5, ticket 022-c). */
export function MicOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M15 9.5V6a3 3 0 0 0-5.8-1M9 9v2a3 3 0 0 0 4.6 2.5M5.5 11a6.5 6.5 0 0 0 10.6 5M18.5 11a6.5 6.5 0 0 1-.6 2.7M12 17.5V21M8.5 21h7M3 3l18 18" />
    </Icon>
  );
}

/** Combiné raccroché : « Raccrocher » (écran C5, ticket 022-c). */
export function HangUpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M3 14.2c5-4.6 13-4.6 18 0l-2.1 2.6-3.7-1.4-.4-2.7a11 11 0 0 0-5.6 0l-.4 2.7-3.7 1.4z" />
    </Icon>
  );
}

/** Cadenas : « La visio n'est jamais enregistrée. » (écran C5, ticket 022-c). */
export function LockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="5" y="11" width="14" height="9.5" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icon>
  );
}

/** Flèche qui revient : « Réessayer » (écran C5, ticket 022-c). */
export function RetryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />
    </Icon>
  );
}

/** Barres de réseau : connexion faible ou coupée (écran C5, ticket 022-e ; maquette, planches 4a et 4c). */
export function SignalIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M5 19v-2M10 19v-5M15 19v-8M20 19V5" />
    </Icon>
  );
}

/** Fenêtre de navigateur : « Ouvrez ce lien dans Chrome ou Safari » (écran C5, ticket 022-e, planche 4d). */
export function BrowserIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="M3 9h18M6.5 6.8h.01M9 6.8h.01" />
    </Icon>
  );
}

/** Deux personnes : « Il y a déjà deux personnes dans cette visio » (écran C5, ticket 022-e, planche 4i). */
export function PeopleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5c.8-3 3.2-4.8 6-4.8s5.2 1.8 6 4.8" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16.5 14.6c2.3.2 4 1.8 4.5 4.4" />
    </Icon>
  );
}

/** Loupe : champ « Chercher un client » (écran P7, ticket 019). */
export function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </Icon>
  );
}

/** Curseurs : entrée « Réglages » du menu du professionnel (ticket 020, maquette P9). */
export function SettingsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </Icon>
  );
}

/** Palette : ligne « Thème » des Réglages (ticket 032-z, maquette P9). */
export function PaletteIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-.9 1.4-1.9-.5-1.2.2-2.4 1.6-2.4h1.7a3.8 3.8 0 0 0 3.8-3.8C20.5 7.3 16.7 3.5 12 3.5z" />
      <circle cx="7.8" cy="11" r="1" />
      <circle cx="10.5" cy="7.6" r="1" />
      <circle cx="14.8" cy="7.8" r="1" />
    </Icon>
  );
}

/** Double coche : message « Reçu » (carte « Messages WhatsApp » de P6, ticket 021-f). */
export function DoubleCheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M2.5 12.5l4.5 4.5L16.5 7.5M11 16l1 1L21.5 7.5" />
    </Icon>
  );
}

/** Porte et flèche : « Se déconnecter » (ticket 020) ; retournée en arabe par `rtl:-scale-x-100`. */
export function LogoutIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M14 4.5H6.5v15H14M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" />
    </Icon>
  );
}

/** Œil : message « Lu » (carte « Messages WhatsApp » de P6, ticket 021-f). */
export function EyeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.75" />
    </Icon>
  );
}

/** Tiret : message « Pas envoyé » (carte « Messages WhatsApp » de P6, ticket 021-f). */
export function DashIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M6 12h12" />
    </Icon>
  );
}

/** Bouclier coché : ligne « Confidentialité » des Réglages (P9, ticket 037 ; planche 1a de `notifications.html`). */
export function ShieldIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M12 3.5l7 2.5v5.5c0 4.3-3 7.7-7 9-4-1.3-7-4.7-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </Icon>
  );
}

/** Deux barres : abonnement suspendu pour impayé (administration, ticket 059-k). */
export function PauseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M9 6v12M15 6v12" />
    </Icon>
  );
}
