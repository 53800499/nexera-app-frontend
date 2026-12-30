import type { Metadata } from "next";
import { NexeraFonctionnalitesView } from "@/modules/vitrine/components/NexeraFonctionnalitesView";

export const metadata: Metadata = {
  title: "Fonctionnalités | NEXERA ERP SYSCOHADA",
  description:
    "Parcourez l'ensemble des fonctionnalités de NEXERA : Comptabilité SYSCOHADA, États Financiers DGI 67 feuilles, Facturation e-MECeF, Trésorerie, Stocks, Immobilisations, Paie RH et Suite Cabinet.",
};

export default function FonctionnalitesPage() {
  return <NexeraFonctionnalitesView />;
}
