import type { Metadata } from "next";
import { ComptaDashboardView } from "@/modules/comptabilite";

export const metadata: Metadata = {
  title: "Comptabilité Générale | NEXERA ERP",
  description:
    "Cœur comptable SYSCOHADA (AUDCIF) : Saisie multi-lignes, double validation, grand livre, balance 6 colonnes et états financiers.",
};

export default function ComptabilitePage() {
  return <ComptaDashboardView />;
}
