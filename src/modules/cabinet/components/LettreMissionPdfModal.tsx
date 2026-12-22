"use client";

import React, { useEffect, useState } from "react";
import { Printer, X } from "lucide-react";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import Button from "@/components/ui/button/Button";
import { cabinetApi } from "../services/cabinetApi.service";
import type { CabinetEntite, CabinetMission } from "../types/cabinet.types";
import { formatTypeMandat, formatTypeMission } from "../utils/cabinetLabels";

interface LettreMissionPdfModalProps {
  mission: CabinetMission | null;
  clientName: string;
  onClose: () => void;
}

export function LettreMissionPdfModal({
  mission,
  clientName,
  onClose,
}: LettreMissionPdfModalProps) {
  const [entite, setEntite] = useState<CabinetEntite | null>(null);

  useEffect(() => {
    if (!mission) return;
    let active = true;
    cabinetApi
      .getEntite()
      .then((data) => {
        if (active) setEntite(data);
      })
      .catch(() => {
        // fallback gracieux sur libellés par défaut
      });
    return () => {
      active = false;
    };
  }, [mission]);

  if (!mission) return null;

  const today = new Date().toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const cabinetName = entite?.raisonSociale || "Cabinet d'Expertise Comptable";

  return (
    <div className="fixed inset-0 z-99999 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-6 sm:p-10 shadow-2xl text-gray-900 space-y-6 my-8">
        {/* En-tête officiel OECCA */}
        <div className="flex items-start justify-between border-b-2 border-indigo-700 pb-4 gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">
              Lettre de Mission — Norme OECCA / SYSCOHADA
            </p>
            <h2 className="text-xl font-extrabold text-gray-900 mt-1">
              {cabinetName}
            </h2>
            <p className="text-xs text-gray-600">
              {entite?.numeroInscriptionOrdre
                ? `Inscrit au Tableau de l'OECCA sous le N° ${entite.numeroInscriptionOrdre}`
                : "Inscrit au Tableau de l'Ordre des Experts-Comptables et Comptables Agréés (OECCA)"}
            </p>
            {(entite?.adresse || entite?.telephone || entite?.emailContact) && (
              <p className="text-[11px] text-gray-500 mt-0.5">
                {[entite.adresse, entite.telephone, entite.emailContact]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            )}
          </div>
          <div className="text-right text-xs text-gray-600 shrink-0">
            <p className="font-semibold">Fait le {today}</p>
            <p className="font-mono text-[11px] text-gray-400 mt-0.5">
              Réf : LDM-{mission.id.slice(0, 8).toUpperCase()}
            </p>
          </div>
        </div>

        {/* Destinataire */}
        <div className="rounded-xl bg-gray-50 p-4 text-xs space-y-1">
          <p className="font-bold uppercase text-gray-500">À l&apos;attention de la Direction Générale de :</p>
          <p className="text-base font-bold text-gray-900">{clientName}</p>
          <p className="text-gray-600">
            Mandat : <strong>{formatTypeMandat(mission.mandat?.typeMandat || "TENUE_COMPTABILITE")}</strong> •
            Mission : <strong>{mission.libelle}</strong> ({formatTypeMission(mission.typeMission)})
          </p>
          {mission.periodeReference && (
            <p className="text-gray-600">Période de référence : {mission.periodeReference}</p>
          )}
        </div>

        {/* Clauses contractuelles */}
        <div className="space-y-4 text-xs leading-relaxed text-gray-800">
          <div>
            <h3 className="font-bold text-sm text-indigo-900">1. Objet et Périmètre de la Mission</h3>
            <p className="mt-1">
              Vous avez confié à <strong>{cabinetName}</strong> une mission de <strong>{mission.libelle}</strong> conduite conformément aux normes professionnelles de l&apos;OECCA, à l&apos;Acte Uniforme OHADA relatif au Droit Comptable et à l&apos;Information Financière (AUDCIF / SYSCOHADA Révisé) et au Code Général des Impôts du Bénin (CGI 2026).
            </p>
          </div>

          <div>
            <h3 className="font-bold text-sm text-indigo-900">2. Obligations Réciproques &amp; Remise des Pièces</h3>
            <p className="mt-1">
              Le Client s&apos;engage à transmettre via le coffre-fort sécurisé Nexera l&apos;ensemble des pièces justificatives (factures de ventes/achats, relevés bancaires, variables de paie) au plus tard le 5 de chaque mois afin de respecter les échéances fiscales du 10 (TVA, AIB, ITS, VPS, CNSS) et du 30 avril (Liasse fiscale &amp; Patente).
            </p>
          </div>

          <div>
            <h3 className="font-bold text-sm text-indigo-900">3. Secret Professionnel, Indépendance &amp; LBC-FT</h3>
            <p className="mt-1">
              Le Cabinet est tenu au secret professionnel absolu et applique les obligations de vigilance KYC / LBC-FT. Toute intervention en mode délégué sur l&apos;espace Nexera du Client fait l&apos;objet d&apos;une double journalisation d&apos;audit.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-sm text-indigo-900">4. Durée, Reconduction &amp; Honoraires</h3>
            <p className="mt-1">
              La présente lettre de mission est conclue pour l&apos;exercice en cours et renouvelable par tacite reconduction sauf dénonciation par écrit avec préavis de trois (3) mois. Les honoraires sont facturés conformément aux conditions convenues entre les parties.
            </p>
          </div>
        </div>

        {/* Double cadre de signatures */}
        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-gray-200 text-xs">
          <div className="rounded-xl border border-gray-200 p-4 min-h-[110px]">
            <p className="font-bold text-gray-700">Pour {cabinetName}</p>
            <p className="text-[11px] text-gray-500 mt-1">L&apos;Expert-Comptable Associé (Cachet &amp; Signature)</p>
          </div>
          <div className="rounded-xl border border-gray-200 p-4 min-h-[110px]">
            <p className="font-bold text-gray-700">Pour l&apos;Entreprise — {clientName}</p>
            <p className="text-[11px] text-gray-500 mt-1">« Lu et approuvé — Bon pour accord » (Dirigeant)</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-gray-200 pt-4 print:hidden">
          <p className="text-[11px] text-gray-500">Modèle OECCA généré par Nexera ERP</p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={onClose} startIcon={<X className="w-3.5 h-3.5" />}>
              Fermer
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                void exportStructuredPdf({
                  fileName: `Lettre_Mission_${clientName.replace(/\s+/g, "_")}.pdf`,
                  title: "LETTRE DE MISSION D'EXPERTISE COMPTABLE",
                  subtitle: `${cabinetName} — Client : ${clientName}`,
                  badge: "NORMES OECCA",
                  meta: [
                    { label: "Cabinet", value: cabinetName },
                    { label: "Entreprise cliente", value: clientName },
                  ],
                  sections: [
                    {
                      type: "text",
                      heading: "Conditions & Durée de la mission",
                      paragraphs: [
                        `La présente lettre de mission définit les conditions d'intervention de ${cabinetName} auprès de ${clientName}, conformément aux normes professionnelles OECCA et à l'Acte Uniforme OHADA.`,
                        "La présente lettre de mission est conclue pour l'exercice en cours et renouvelable par tacite reconduction sauf dénonciation par écrit avec préavis de trois (3) mois. Les honoraires sont facturés conformément aux conditions convenues entre les parties.",
                      ],
                    },
                  ],
                })
              }
              startIcon={<Printer className="w-3.5 h-3.5" />}
            >
              Exporter PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
