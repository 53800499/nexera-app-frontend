import type { Metadata } from "next";
import { NexeraVitrineView } from "@/modules/vitrine/components/NexeraVitrineView";

export const metadata: Metadata = {
  title: "NEXERA ERP | L'infrastructure financière et comptable SYSCOHADA",
  description:
    "Comptabilité SYSCOHADA révisé, facturation normalisée e-MECeF, liasse DGI 67 feuilles, trésorerie, stocks, immobilisations, paie RH et suite cabinet.",
};

export default function AccueilVitrinePage() {
  return <NexeraVitrineView />;
}
