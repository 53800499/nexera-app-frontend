import type { Metadata } from "next";
import { MigrationComptaView } from "@/modules/comptabilite";

export const metadata: Metadata = {
  title: "Migration Base Comptable | NEXERA ERP",
  description: "Reprise de base comptable (FEC / Excel) avec simulation préalable et export intégral.",
};

export default function MigrationComptaPage() {
  return <MigrationComptaView />;
}
