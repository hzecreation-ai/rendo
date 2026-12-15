import { redirect } from "next/navigation";
import { PRO_LOGIN_PATH } from "../../auth/paths";

// Tant que la page de présentation n'existe pas (ticket 033, qui supprimera ce fichier), `/` mène à P1
// (ticket 008, CA8 ; ADR 007).
export default function HomePage() {
  redirect(PRO_LOGIN_PATH);
}
