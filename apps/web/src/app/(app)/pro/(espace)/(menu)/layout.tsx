import type { ReactNode } from "react";
import { ProMenuFrame } from "../menu-frame";

/** Écrans de l'espace du professionnel, une fois la mise en route finie (agenda…), dans le cadre commun. */
export default function ProMenuLayout({ children }: { children: ReactNode }) {
  return (
    <ProMenuFrame>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
    </ProMenuFrame>
  );
}
