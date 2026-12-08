import type { Metadata } from "next";
import { AuditComptaView } from "@/modules/comptabilite";

export const metadata: Metadata = {
  title: "Journal d'Audit Comptable | NEXERA ERP",
  description: "Piste d'audit immuable des écritures, validations, clôtures et exports FEC.",
};

export default function AuditComptaPage() {
  return <AuditComptaView />;
}
