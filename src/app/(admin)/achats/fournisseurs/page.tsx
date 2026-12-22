import type { Metadata } from "next";
import { FournisseursView } from "@/modules/achats/components/FournisseursView";

export const metadata: Metadata = {
  title: "Fournisseurs (Compte 401) | NEXERA ERP",
};

export default function FournisseursPage() {
  return <FournisseursView />;
}
