"use client";

import React, { useEffect, useMemo, useState } from "react";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import { Download, Plus, RefreshCw, Search, ShieldCheck } from "lucide-react";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { cabinetApi } from "../services/cabinetApi.service";
import type { CabinetClientMandat } from "../types/cabinet.types";
import { formatMandatSelectOption } from "../utils/cabinetLabels";

export interface CabinetKycItem {
  id: string;
  cabinetClientMandatId: string;
  dirigeantNom: string;
  pieceIdentiteType: string;
  pieceIdentiteNumero?: string | null;
  beneficiairesEffectifs: string;
  ifuClient?: string | null;
  rccmClient?: string | null;
  niveauRisqueLbcFt: "FAIBLE" | "MOYEN" | "ELEVE";
  statutKyc: "A_COMPLETER" | "CONFORME" | "VIGILANCE_RENFORCEE" | "BLOQUE";
  dateVerification: string;
  verifiePar?: string | null;
  notes?: string | null;
}

const STATUT_KYC_LABELS: Record<CabinetKycItem["statutKyc"], string> = {
  A_COMPLETER: "À compléter",
  CONFORME: "Conforme",
  VIGILANCE_RENFORCEE: "Vigilance renforcée",
  BLOQUE: "Bloqué",
};

const RISQUE_LABELS: Record<CabinetKycItem["niveauRisqueLbcFt"], string> = {
  FAIBLE: "Risque faible",
  MOYEN: "Risque moyen",
  ELEVE: "Risque élevé",
};

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export function KycLbcFtPanel({
  mandats,
  getClientName,
}: {
  mandats: CabinetClientMandat[];
  getClientName: (tenantId?: string | null) => string | undefined;
}) {
  const { showResult } = useActionFeedback();
  const [items, setItems] = useState<CabinetKycItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [mandatId, setMandatId] = useState("");
  const [dirigeantNom, setDirigeantNom] = useState("");
  const [pieceIdentiteType, setPieceIdentiteType] = useState("CIP");
  const [pieceIdentiteNumero, setPieceIdentiteNumero] = useState("");
  const [beneficiairesEffectifs, setBeneficiairesEffectifs] = useState("");
  const [ifuClient, setIfuClient] = useState("");
  const [rccmClient, setRccmClient] = useState("");
  const [niveauRisqueLbcFt, setNiveauRisqueLbcFt] = useState<"FAIBLE" | "MOYEN" | "ELEVE">("FAIBLE");
  const [statutKyc, setStatutKyc] = useState<
    "A_COMPLETER" | "CONFORME" | "VIGILANCE_RENFORCEE" | "BLOQUE"
  >("CONFORME");
  const [notes, setNotes] = useState("");

  const loadKyc = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await cabinetApi.listKycDossiers();
      setItems(data || []);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les dossiers KYC / LBC-FT.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadKyc();
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((k) => {
      if (statusFilter !== "ALL" && k.statutKyc !== statusFilter) return false;
      if (!q) return true;
      const m = mandats.find((x) => x.id === k.cabinetClientMandatId);
      const clientLabel = formatMandatSelectOption(m, getClientName(m?.clientTenantId)).toLowerCase();
      return (
        clientLabel.includes(q) ||
        k.dirigeantNom.toLowerCase().includes(q) ||
        (k.ifuClient || "").toLowerCase().includes(q) ||
        k.beneficiairesEffectifs.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, mandats, getClientName]);

  const openForEdit = (item?: CabinetKycItem) => {
    if (item) {
      setMandatId(item.cabinetClientMandatId);
      setDirigeantNom(item.dirigeantNom);
      setPieceIdentiteType(item.pieceIdentiteType || "CIP");
      setPieceIdentiteNumero(item.pieceIdentiteNumero || "");
      setBeneficiairesEffectifs(item.beneficiairesEffectifs);
      setIfuClient(item.ifuClient || "");
      setRccmClient(item.rccmClient || "");
      setNiveauRisqueLbcFt(item.niveauRisqueLbcFt);
      setStatutKyc(item.statutKyc);
      setNotes(item.notes || "");
    } else {
      setMandatId(mandats[0]?.id || "");
      setDirigeantNom("");
      setPieceIdentiteType("CIP");
      setPieceIdentiteNumero("");
      setBeneficiairesEffectifs("");
      setIfuClient("");
      setRccmClient("");
      setNiveauRisqueLbcFt("FAIBLE");
      setStatutKyc("CONFORME");
      setNotes("");
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mandatId || !dirigeantNom.trim() || !beneficiairesEffectifs.trim()) return;
    if (ifuClient.trim() && !/^\d{13}$/.test(ifuClient.trim())) {
      await showResult({
        variant: "error",
        title: "Format IFU invalide",
        message: "Le numéro IFU client doit comporter exactement 13 chiffres.",
      });
      return;
    }

    try {
      setSaving(true);
      await cabinetApi.upsertKycDossier({
        cabinetClientMandatId: mandatId,
        dirigeantNom: dirigeantNom.trim(),
        pieceIdentiteType,
        pieceIdentiteNumero: pieceIdentiteNumero.trim() || undefined,
        beneficiairesEffectifs: beneficiairesEffectifs.trim(),
        ifuClient: ifuClient.trim() || undefined,
        rccmClient: rccmClient.trim() || undefined,
        niveauRisqueLbcFt,
        statutKyc,
        notes: notes.trim() || undefined,
      });
      setShowModal(false);
      await loadKyc();
      await showResult({
        variant: "success",
        title: "Dossier KYC / LBC-FT enregistré",
        message: "La fiche de vigilance client a été mise à jour avec horodatage.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Enregistrement impossible",
        message: err?.message || "Impossible d'enregistrer ce dossier KYC.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    if (filteredItems.length === 0) return;
    const rows = [
      "Dossier;Dirigeant;Piece Identite;Beneficiaires Effectifs;IFU;RCCM;Risque LBC-FT;Statut KYC;Verifie le",
      ...filteredItems.map((k) => {
        const m = mandats.find((x) => x.id === k.cabinetClientMandatId);
        const dossier = formatMandatSelectOption(m, getClientName(m?.clientTenantId)).replace(/;/g, ",");
        return [
          dossier,
          k.dirigeantNom.replace(/;/g, ","),
          `${k.pieceIdentiteType} ${k.pieceIdentiteNumero || ""}`.trim(),
          k.beneficiairesEffectifs.replace(/;/g, ","),
          k.ifuClient || "",
          k.rccmClient || "",
          RISQUE_LABELS[k.niveauRisqueLbcFt] || k.niveauRisqueLbcFt,
          STATUT_KYC_LABELS[k.statutKyc] || k.statutKyc,
          new Date(k.dateVerification).toISOString().slice(0, 10),
        ].join(";");
      }),
    ];
    await previewAndDownloadFile(
      "\uFEFF" + rows.join("\r\n"),
      `nexera-registre-kyc-lbcft-${new Date().toISOString().slice(0, 10)}.csv`,
      {
        title: "Registre de Vigilance KYC / LBC-FT",
        summary: [{ label: "Dossiers KYC", value: `${filteredItems.length} dossier(s)` }],
        onDownloaded: () => {
          void showResult({
            variant: "success",
            title: "Registre KYC exporté",
            message: `${filteredItems.length} dossier(s) KYC/LBC-FT exporté(s).`,
          });
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Registre de Vigilance KYC / LBC-FT (Obligation OECCA)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Identification du dirigeant, des bénéficiaires effectifs, pièces IFU/RCCM et classification du risque anti-blanchiment.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={loadKyc}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
            >
              Actualiser
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={filteredItems.length === 0}
              startIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => openForEdit()}
              disabled={mandats.length === 0}
              startIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Compléter un Dossier KYC
            </Button>
          </div>
        </div>

        {/* Barre de recherche & filtre statut */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher dossier, dirigeant, IFU..."
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="w-full sm:w-52">
              <Select2 value={statusFilter} onValueChange={setStatusFilter}>
                <option value="ALL">Tous les statuts ({items.length})</option>
                <option value="CONFORME">Conformes</option>
                <option value="A_COMPLETER">À compléter</option>
                <option value="VIGILANCE_RENFORCEE">Vigilance renforcée</option>
                <option value="BLOQUE">Bloqués</option>
              </Select2>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState title="Erreur chargement KYC" message={error} onRetry={loadKyc} />
      ) : loading ? (
        <LoadingBlock label="Chargement des dossiers KYC / LBC-FT..." />
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700">
          {items.length === 0
            ? "Aucun dossier KYC / LBC-FT renseigné pour le moment."
            : "Aucun dossier KYC ne correspond à vos filtres."}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredItems.map((k) => {
            const m = mandats.find((x) => x.id === k.cabinetClientMandatId);
            return (
              <div
                key={k.id}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-gray-900 dark:text-white">
                      {formatMandatSelectOption(m, getClientName(m?.clientTenantId))}
                    </p>
                    <p className="text-gray-500">Dirigeant : {k.dirigeantNom}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge
                      color={
                        k.statutKyc === "CONFORME"
                          ? "success"
                          : k.statutKyc === "BLOQUE"
                            ? "error"
                            : "warning"
                      }
                      variant="light"
                      size="sm"
                    >
                      {STATUT_KYC_LABELS[k.statutKyc] || k.statutKyc}
                    </Badge>
                    <Badge
                      color={
                        k.niveauRisqueLbcFt === "ELEVE"
                          ? "error"
                          : k.niveauRisqueLbcFt === "MOYEN"
                            ? "warning"
                            : "primary"
                      }
                      variant="light"
                      size="sm"
                    >
                      {RISQUE_LABELS[k.niveauRisqueLbcFt] || k.niveauRisqueLbcFt}
                    </Badge>
                  </div>
                </div>
                <p className="text-gray-600 dark:text-gray-300">
                  <strong>Bénéficiaires effectifs :</strong> {k.beneficiairesEffectifs}
                </p>
                <div className="flex flex-wrap gap-3 text-[11px] font-mono text-gray-500">
                  <span>
                    Pièce : {k.pieceIdentiteType} {k.pieceIdentiteNumero || "-"}
                  </span>
                  {k.ifuClient && <span>IFU : {k.ifuClient}</span>}
                  {k.rccmClient && <span>RCCM : {k.rccmClient}</span>}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-400">
                  <span>
                    Vérifié le {new Date(k.dateVerification).toLocaleDateString("fr-FR")}
                    {k.verifiePar ? ` par ${k.verifiePar}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => openForEdit(k)}
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Mettre à jour
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)}>
        <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Fiche de Vigilance KYC / LBC-FT
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Dossier Client (Mandat) <span className="text-rose-500">*</span></label>
              <Select2 value={mandatId} onValueChange={setMandatId}>
                <option value="">Sélectionner un mandat...</option>
                {mandats.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatMandatSelectOption(m, getClientName(m.clientTenantId))}
                  </option>
                ))}
              </Select2>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Nom &amp; Prénoms du Dirigeant <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={dirigeantNom}
                onChange={(e) => setDirigeantNom(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Type de pièce d&apos;identité</label>
              <Select2 value={pieceIdentiteType} onValueChange={setPieceIdentiteType}>
                <option value="CIP">CIP (Bénin)</option>
                <option value="CNI">Carte Nationale d&apos;Identité</option>
                <option value="PASSEPORT">Passeport</option>
                <option value="CARTE_SEJOUR">Carte de séjour</option>
              </Select2>
            </div>

            <div>
              <label className="block font-medium mb-1">N° de pièce d&apos;identité</label>
              <input
                type="text"
                value={pieceIdentiteNumero}
                onChange={(e) => setPieceIdentiteNumero(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">
                Bénéficiaires effectifs (&ge; 25 % du capital) <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={beneficiairesEffectifs}
                onChange={(e) => setBeneficiairesEffectifs(e.target.value)}
                placeholder="Ex: M. X (60%), Mme Y (40%)"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">IFU Client (13 chiffres)</label>
              <input
                type="text"
                maxLength={13}
                value={ifuClient}
                onChange={(e) => setIfuClient(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">RCCM Client</label>
              <input
                type="text"
                value={rccmClient}
                onChange={(e) => setRccmClient(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Niveau de risque LBC-FT</label>
              <Select2
                value={niveauRisqueLbcFt}
                onValueChange={(v) => setNiveauRisqueLbcFt(v as "FAIBLE" | "MOYEN" | "ELEVE")}
              >
                <option value="FAIBLE">Faible (Vigilance standard)</option>
                <option value="MOYEN">Moyen (Vigilance complémentaire)</option>
                <option value="ELEVE">Élevé (Vigilance renforcée)</option>
              </Select2>
            </div>

            <div>
              <label className="block font-medium mb-1">Statut du dossier KYC</label>
              <Select2
                value={statutKyc}
                onValueChange={(v) =>
                  setStatutKyc(v as "A_COMPLETER" | "CONFORME" | "VIGILANCE_RENFORCEE" | "BLOQUE")
                }
              >
                <option value="CONFORME">Conforme</option>
                <option value="A_COMPLETER">À compléter</option>
                <option value="VIGILANCE_RENFORCEE">Vigilance renforcée</option>
                <option value="BLOQUE">Bloqué (Non conforme)</option>
              </Select2>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={saving}>
              {saving ? "Enregistrement..." : "Enregistrer la fiche KYC"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
