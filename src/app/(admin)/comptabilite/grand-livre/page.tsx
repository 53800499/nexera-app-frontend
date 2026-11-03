import type { Metadata } from "next";
import { GrandLivreView } from "@/modules/comptabilite";

export const metadata: Metadata = {
  title: "Grand Livre Général | NEXERA ERP",
  description: "Consultation du grand livre chronologique avec solde progressif et à-nouveaux.",
};

export default function GrandLivrePage() {
  return <GrandLivreView />;
}
