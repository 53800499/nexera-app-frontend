import type { Metadata } from "next";
import { NexeraDocumentationView } from "@/modules/vitrine/components/NexeraDocumentationView";

export const metadata: Metadata = {
  title: "Documentation fonctionnelle | NEXERA ERP SYSCOHADA",
  description:
    "Guide fonctionnel complet de NEXERA : prise en main, saisie d'écritures, clôture et à-nouveaux 121/129, immobilisations, export DGI 67 feuilles, FEC Arrêté N°1085 et liaison Cabinet.",
};

export default function DocumentationPage() {
  return <NexeraDocumentationView />;
}
