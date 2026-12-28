import type { SubscriptionState } from "@rdv/domain";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  DotsIcon,
  LockIcon,
  PauseIcon,
  TrashIcon,
} from "../components/ui/icons";

/** Carte de l'administration (maquette, `.card` et `.lst`). */
export const CARD_CLASSES = "rounded-card border border-border bg-surface shadow-card";

const TAG_CLASSES =
  "inline-flex max-w-full items-center gap-1 justify-self-start rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold";

/** L'état porte toujours une icône et un mot ; deux états de même couleur n'ont jamais la même icône (maquette A2). */
const STATUS_TAGS: Record<SubscriptionState, { classes: string; Icon: typeof AlertIcon }> = {
  GRACE: { classes: "bg-pending-bg text-pending", Icon: AlertIcon },
  TRIAL: { classes: "bg-primary-soft text-primary-text", Icon: ClockIcon },
  ACTIVE: { classes: "bg-success-bg text-success", Icon: CheckIcon },
  SUSPENDED_UNPAID: { classes: "bg-cancelled-bg text-cancelled", Icon: PauseIcon },
  SUSPENDED_MANUALLY: { classes: "bg-cancelled-bg text-cancelled", Icon: LockIcon },
  DELETING: { classes: "bg-cancelled-bg text-cancelled", Icon: TrashIcon },
  NOT_OPEN: {
    classes: "bg-surface text-text-muted shadow-[inset_0_0_0_1px_var(--color-border-input)]",
    Icon: DotsIcon,
  },
};

export function StatusTag({ state, text }: { state: SubscriptionState; text: string }) {
  const { classes, Icon } = STATUS_TAGS[state];
  return <Tag classes={classes} Icon={Icon} text={text} />;
}

/** Étiquette seule, pour ce qui n'est pas un état (« Annulé le… »). */
export function Tag({ classes, Icon, text }: { classes: string; Icon: typeof AlertIcon; text: string }) {
  return (
    <span className={`${TAG_CLASSES} ${classes}`}>
      <Icon className="size-[1em]" strokeWidth={2.25} />
      {text}
    </span>
  );
}
