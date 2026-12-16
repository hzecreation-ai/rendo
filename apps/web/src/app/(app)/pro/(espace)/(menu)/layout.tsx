import type { ReactNode } from "react";
import { ProMenuFrame } from "../menu-frame";

/** Écrans de l'espace du professionnel, une fois la mise en route finie (agenda…), dans le cadre commun. */
export default function ProMenuLayout({ children }: { children: ReactNode }) {
  return (
    <ProMenuFrame current="agenda">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pt-4 pb-6 @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
        {children}
      </main>
    </ProMenuFrame>
  );
}
