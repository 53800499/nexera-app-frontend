"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSignature,
  Printer,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";
import { LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";

const INPUT_CLASS =
  "w-full h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs sm:text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const formatXof = (val?: number | null) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

const CYCLES_OHADA = [
  "TRESORERIE",
  "CLIENTS",
  "FOURNISSEURS",
  "STOCKS",
  "IMMOBILISATIONS",
  "PERSONNEL",
  "ETAT_FISCAL",
  "CAPITAUX",
];

type SubTab = "audit" | "fiscal" | "workpapers" | "attestations" | "automatisation" | "plaquette";

interface CompanyOption {
  id?: string;
  companyTenantId?: string;
  name?: string | null;
  companyName?: string | null;
}

const getCompanyId = (c: CompanyOption) => c.companyTenantId || c.id || "";
const getCompanyName = (c: CompanyOption) =>
  c.companyName || c.name || getCompanyId(c).slice(0, 8);

export function CabinetExpertEngineView({ companies }: { companies: CompanyOption[] }) {
  const { showResult } = useActionFeedback();
  const cabinetTenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryClient = useQueryClient();
  const [companyId, setCompanyId] = useState<string>("");
  const [annee, setAnnee] = useState<number>(new Date().getFullYear());
  const [subTab, setSubTab] = useState<SubTab>("audit");

  // 2. Passage fiscal IS (form state)
  const [pfData, setPfData] = useState<any>(null);
  const [reintegrations, setReintegrations] = useState<Array<{ code: string; libelle: string; montant: number }>>([]);
  const [deductions, setDeductions] = useState<Array<{ code: string; libelle: string; montant: number }>>([]);
  const [deficits, setDeficits] = useState<Array<{ annee: number; montant: number }>>([]);
  const [tauxIs, setTauxIs] = useState(30);
  const [acomptesIs, setAcomptesIs] = useState(0);
  const [imfIs, setImfIs] = useState(250000);
  const [newReintLabel, setNewReintLabel] = useState("");
  const [newReintAmt, setNewReintAmt] = useState(0);
  const [newDedLabel, setNewDedLabel] = useState("");
  const [newDedAmt, setNewDedAmt] = useState(0);
  const [savingPf, setSavingPf] = useState(false);

  // 3. Workpapers & Circularisations (form state)
  const [wpType, setWpType] = useState<"WORKPAPER" | "CIRCULARISATION">("WORKPAPER");
  const [wpCycle, setWpCycle] = useState("TRESORERIE");
  const [wpCompte, setWpCompte] = useState("");
  const [wpTitre, setWpTitre] = useState("");
  const [wpTiers, setWpTiers] = useState("");
  const [wpSolde, setWpSolde] = useState(0);
  const [wpConfirme, setWpConfirme] = useState("");
  const [wpComment, setWpComment] = useState("");

  // 4. Attestations scellées SHA-256 (form state)
  const [attMission, setAttMission] = useState("PRESENTATION");
  const [attSignataire, setAttSignataire] = useState("");
  const [attOrdre, setAttOrdre] = useState("");
  const [attReserve, setAttReserve] = useState("");
  const [previewAtt, setPreviewAtt] = useState<any>(null);

  // 5. Pré-compta OCR, Cut-Off, Règles bancaires, Lettrage (form state)
  const [ocrText, setOcrText] = useState("");
  const [ocrFournisseur, setOcrFournisseur] = useState("");
  const [ocrNumFac, setOcrNumFac] = useState("");
  const [ocrHt, setOcrHt] = useState(0);
  const [ocrTva, setOcrTva] = useState(0);
  const [ocrCompteCharge, setOcrCompteCharge] = useState("6011");

  const [cutType, setCutType] = useState<"CCA" | "PCA" | "FNP" | "FAE" | "PROVISION_CLIENT">("CCA");
  const [cutMontant, setCutMontant] = useState(0);
  const [cutContrepartie, setCutContrepartie] = useState("616");
  const [cutLibelle, setCutLibelle] = useState("");
  const [cutExtourne, setCutExtourne] = useState(true);

  const [regMotCle, setRegMotCle] = useState("");
  const [regSens, setRegSens] = useState("DEBIT");
  const [regCompte, setRegCompte] = useState("6052");
  const [regTva, setRegTva] = useState(18);
  const [runningLettrage, setRunningLettrage] = useState(false);

  useEffect(() => {
    if (!companyId && companies.length > 0) {
      setCompanyId(getCompanyId(companies[0]));
    }
  }, [companies, companyId]);

  const canQuery = cabinetTenantId !== "anonymous" && Boolean(companyId);

  const auditQuery = useQuery<any>({
    queryKey: TENANT_QUERY_KEYS.cabinetExpertAudit(cabinetTenantId, companyId, annee),
    queryFn: () => authorizedFetch(`/cabinet/expert/${companyId}/audit-controls?annee=${annee}`),
    enabled: canQuery && subTab === "audit",
  });
  const auditData = auditQuery.data ?? null;
  const loadingAudit = auditQuery.isLoading;

  const fiscalQuery = useQuery<any>({
    queryKey: TENANT_QUERY_KEYS.cabinetExpertFiscal(cabinetTenantId, companyId, annee),
    queryFn: () => authorizedFetch(`/cabinet/expert/${companyId}/passage-fiscal?annee=${annee}`),
    enabled: canQuery && subTab === "fiscal",
  });

  useEffect(() => {
    const res = fiscalQuery.data;
    if (!res) return;
    setPfData(res);
    setReintegrations(Array.isArray(res?.reintegrationsJson) ? res.reintegrationsJson : []);
    setDeductions(Array.isArray(res?.deductionsJson) ? res.deductionsJson : []);
    setDeficits(Array.isArray(res?.deficitsAnterieursJson) ? res.deficitsAnterieursJson : []);
    setTauxIs(Number(res?.tauxIs ?? 30));
    setAcomptesIs(Number(res?.acomptesVerses ?? 0));
    setImfIs(Number(res?.impotMinimumForfaitaire ?? 250000));
  }, [fiscalQuery.data]);

  const workpapersQuery = useQuery<any[]>({
    queryKey: TENANT_QUERY_KEYS.cabinetExpertWorkpapers(cabinetTenantId, companyId, annee),
    queryFn: async () => {
      const res: any = await authorizedFetch(`/cabinet/expert/${companyId}/workpapers?annee=${annee}`);
      return Array.isArray(res) ? res : [];
    },
    enabled: canQuery && subTab === "workpapers",
  });
  const workpapers = workpapersQuery.data ?? [];

  const attestationsQuery = useQuery<any[]>({
    queryKey: TENANT_QUERY_KEYS.cabinetExpertAttestations(cabinetTenantId, companyId),
    queryFn: async () => {
      const res: any = await authorizedFetch(`/cabinet/expert/${companyId}/attestations`);
      return Array.isArray(res) ? res : [];
    },
    enabled: canQuery && subTab === "attestations",
  });
  const attestations = attestationsQuery.data ?? [];

  const autoQuery = useQuery<{ pieces: any[]; regles: any[] }>({
    queryKey: TENANT_QUERY_KEYS.cabinetExpertAutomatisation(cabinetTenantId, companyId),
    queryFn: async () => {
      const [p, r] = await Promise.all([
        authorizedFetch(`/cabinet/expert/${companyId}/precompta`),
        authorizedFetch(`/cabinet/expert/${companyId}/regles-bancaires`),
      ]);
      return {
        pieces: Array.isArray(p) ? p : [],
        regles: Array.isArray(r) ? r : [],
      };
    },
    enabled: canQuery && subTab === "automatisation",
  });
  const pieces = autoQuery.data?.pieces ?? [];
  const regles = autoQuery.data?.regles ?? [];

  const plaquetteQuery = useQuery<any>({
    queryKey: TENANT_QUERY_KEYS.cabinetExpertPlaquette(cabinetTenantId, companyId, annee),
    queryFn: () => authorizedFetch(`/cabinet/expert/${companyId}/plaquette?annee=${annee}`),
    enabled: canQuery && subTab === "plaquette",
  });
  const plaquette = plaquetteQuery.data ?? null;
  const loadingPlaquette = plaquetteQuery.isLoading;

  const loadWorkpapers = async (cid: string, yr: number) => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetExpertWorkpapers(cabinetTenantId, cid, yr),
    });
  };
  const loadAttestations = async (cid: string) => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetExpertAttestations(cabinetTenantId, cid),
    });
  };
  const loadAutomatisation = async (cid: string) => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetExpertAutomatisation(cabinetTenantId, cid),
    });
  };

  // --- Handlers ---
  const handleSavePassageFiscal = async (statut: "BROUILLON" | "VALIDE") => {
    if (!companyId || !pfData) return;
    setSavingPf(true);
    try {
      const res: any = await authorizedFetch(`/cabinet/expert/${companyId}/passage-fiscal`, {
        method: "PUT",
        body: JSON.stringify({
          exerciceAnnee: annee,
          resultatComptable: pfData.resultatComptableLive ?? pfData.resultatComptable ?? 0,
          chiffreAffaires: pfData.chiffreAffairesLive ?? pfData.chiffreAffaires ?? 0,
          reintegrations,
          deductions,
          deficitsAnterieurs: deficits,
          tauxIs,
          impotMinimumForfaitaire: imfIs,
          acomptesVerses: acomptesIs,
          statut,
        }),
      });
      setPfData({ ...(res || {}), companyName: pfData.companyName, resultatComptableLive: pfData.resultatComptableLive, chiffreAffairesLive: pfData.chiffreAffairesLive });
      await showResult({
        variant: "success",
        title: statut === "VALIDE" ? "Passage fiscal validé" : "Passage fiscal enregistré",
        message: "Le calcul du résultat fiscal et de l'IS dû a été sauvegardé.",
      });
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur", message: err?.message || "Enregistrement impossible." });
    } finally {
      setSavingPf(false);
    }
  };

  const handleAddWorkpaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !wpTitre.trim()) return;
    try {
      await authorizedFetch(`/cabinet/expert/${companyId}/workpapers`, {
        method: "POST",
        body: JSON.stringify({
          exerciceAnnee: annee,
          typeItem: wpType,
          cycleCode: wpCycle,
          compteNumero: wpCompte.trim() || undefined,
          titre: wpTitre.trim(),
          tiersNom: wpTiers.trim() || undefined,
          soldeComptable: Number(wpSolde) || 0,
          soldeConfirme: wpConfirme !== "" ? Number(wpConfirme) : null,
          commentaire: wpComment.trim() || undefined,
        }),
      });
      setWpTitre("");
      setWpCompte("");
      setWpTiers("");
      setWpSolde(0);
      setWpConfirme("");
      setWpComment("");
      await loadWorkpapers(companyId, annee);
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur", message: err?.message || "Ajout impossible." });
    }
  };

  const handleVisaWorkpaper = async (id: string, visa: "COLLABORATEUR" | "ASSOCIE") => {
    try {
      await authorizedFetch(`/cabinet/expert/workpapers/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ visa }),
      });
      await loadWorkpapers(companyId, annee);
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur visa", message: err?.message || "Action impossible." });
    }
  };

  const handleExportDat = async () => {
    if (!companyId) return;
    try {
      const dat = await authorizedFetch(`/cabinet/expert/${companyId}/dat-export?annee=${annee}`);
      const blob = new Blob([JSON.stringify(dat, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `DAT_${annee}_${companyId.slice(0, 8)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      await showResult({ variant: "error", title: "Export DAT impossible", message: err?.message || "Erreur export." });
    }
  };

  const handleEmitAttestation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    try {
      const created = await authorizedFetch(`/cabinet/expert/${companyId}/attestations`, {
        method: "POST",
        body: JSON.stringify({
          exerciceAnnee: annee,
          typeMission: attMission,
          signataireNom: attSignataire.trim() || undefined,
          numeroOrdre: attOrdre.trim() || undefined,
          reserveTexte: attReserve.trim() || undefined,
        }),
      });
      setAttReserve("");
      setPreviewAtt(created);
      await loadAttestations(companyId);
      await showResult({
        variant: "success",
        title: "Attestation scellée SHA-256 émise",
        message: "L'attestation officielle ONECCA/OHADA a été horodatée et scellée.",
      });
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur", message: err?.message || "Émission impossible." });
    }
  };

  const handleAddPiece = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    try {
      await authorizedFetch(`/cabinet/expert/${companyId}/precompta`, {
        method: "POST",
        body: JSON.stringify({
          fournisseurNom: ocrFournisseur.trim() || undefined,
          numeroFacture: ocrNumFac.trim() || undefined,
          montantHt: Number(ocrHt) || 0,
          montantTva: Number(ocrTva) || 0,
          montantTtc: (Number(ocrHt) || 0) + (Number(ocrTva) || 0),
          compteChargeNumero: ocrCompteCharge.trim() || "6011",
          texteExtrait: ocrText.trim() || undefined,
        }),
      });
      setOcrText("");
      setOcrFournisseur("");
      setOcrNumFac("");
      setOcrHt(0);
      setOcrTva(0);
      await loadAutomatisation(companyId);
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur", message: err?.message || "Enregistrement pièce impossible." });
    }
  };

  const handleComptabiliserPiece = async (pieceId: string) => {
    try {
      await authorizedFetch(`/cabinet/expert/${companyId}/precompta/${pieceId}/comptabiliser`, {
        method: "POST",
      });
      await loadAutomatisation(companyId);
      await showResult({
        variant: "success",
        title: "Écriture générée en brouillon",
        message: "La facture a été comptabilisée en 1 clic dans le journal d'achats du client.",
      });
    } catch (err: any) {
      await showResult({ variant: "error", title: "Comptabilisation impossible", message: err?.message || "Erreur." });
    }
  };

  const handleGenerateCutoff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || cutMontant <= 0) return;
    try {
      const res: any = await authorizedFetch(`/cabinet/expert/${companyId}/cutoff/generer`, {
        method: "POST",
        body: JSON.stringify({
          typeCutoff: cutType,
          montant: Number(cutMontant),
          compteContrepartie: cutContrepartie.trim(),
          libelle: cutLibelle.trim() || `Régularisation ${cutType}`,
          genererExtourneN1: cutExtourne,
        }),
      });
      setCutMontant(0);
      setCutLibelle("");
      await showResult({
        variant: "success",
        title: "Cut-off généré",
        message: res?.message || "Écritures de régularisation générées en brouillon.",
      });
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur Cut-off", message: err?.message || "Génération impossible." });
    }
  };

  const handleAddRegle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !regMotCle.trim() || !regCompte.trim()) return;
    try {
      await authorizedFetch(`/cabinet/expert/${companyId}/regles-bancaires`, {
        method: "POST",
        body: JSON.stringify({
          motCle: regMotCle.trim(),
          sens: regSens,
          compteNumero: regCompte.trim(),
          tauxTva: Number(regTva) || 0,
        }),
      });
      setRegMotCle("");
      await loadAutomatisation(companyId);
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur", message: err?.message || "Création règle impossible." });
    }
  };

  const handleRunLettrageAuto = async () => {
    if (!companyId) return;
    setRunningLettrage(true);
    try {
      const res: any = await authorizedFetch(`/cabinet/expert/${companyId}/lettrage-auto`, {
        method: "POST",
      });
      await showResult({
        variant: "success",
        title: "Lettrage automatique terminé",
        message: res?.message || `${res?.nbPairesLettrees || 0} paire(s) lettrée(s).`,
      });
    } catch (err: any) {
      await showResult({ variant: "error", title: "Erreur lettrage", message: err?.message || "Impossible." });
    } finally {
      setRunningLettrage(false);
    }
  };

  if (companies.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
        Aucun dossier client rattaché. Liez une entreprise à votre cabinet pour activer le Moteur Expert-Comptable V2.4.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Barre de sélection Dossier + Exercice */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-brand-200/70 bg-brand-50/40 p-4 dark:border-brand-500/20 dark:bg-brand-500/5 print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px]">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Dossier client à auditer <span className="text-rose-500">*</span>
            </label>
            <Select2
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {companies.map((c) => {
                const cid = getCompanyId(c);
                return (
                  <option key={cid} value={cid}>
                    {getCompanyName(c)}
                  </option>
                );
              })}
            </Select2>
          </div>
          <div className="w-28">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Exercice
            </label>
            <input
              type="number"
              value={annee}
              onChange={(e) => setAnnee(Number(e.target.value) || new Date().getFullYear())}
              className={`mt-1 ${INPUT_CLASS}`}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={handleExportDat}>
            <Download className="h-3.5 w-3.5" />
            Exporter Dossier Annuel (DAT)
          </Button>
          <Button
            size="sm"
            variant="brand"
            onClick={() => {
              const sections: any[] = [];
              if (auditData) {
                sections.push({
                  type: "kpis",
                  heading: `Synthèse Audit OHADA (${auditData.exerciceAnnee})`,
                  items: [
                    { label: "Score d'audit", value: `${auditData.scoreAudit} / 100` },
                    { label: "Conformes", value: String(auditData.synthese.conformes) },
                    { label: "Alertes", value: String(auditData.synthese.alertes) },
                    { label: "Critiques", value: String(auditData.synthese.critiques) },
                  ],
                });
                sections.push({
                  type: "table",
                  heading: "Détail des 8 contrôles OHADA",
                  headers: ["Code", "Catégorie", "Contrôle", "Sévérité", "Détails"],
                  rows: auditData.controls.map((c: any) => [
                    c.code,
                    c.categorie,
                    c.titre,
                    c.severite,
                    c.details,
                  ]),
                });
              }
              if (plaquette) {
                sections.push({
                  type: "table",
                  heading: `Soldes Intermédiaires de Gestion (SIG ${plaquette.exerciceAnnee})`,
                  headers: ["Indicateur", "Montant (XOF)"],
                  rightAlignCols: [1],
                  rows: [
                    ["Chiffre d'Affaires (70)", formatXof(plaquette.sig.chiffreAffaires)],
                    ["Marge Commerciale", formatXof(plaquette.sig.margeCommerciale)],
                    ["Valeur Ajoutée (VA)", formatXof(plaquette.sig.valeurAjoutee)],
                    ["EBE", formatXof(plaquette.sig.ebe)],
                    ["Résultat d'Exploitation", formatXof(plaquette.sig.resultatExploitation)],
                    ["Résultat Net", formatXof(plaquette.sig.resultatNet)],
                    ["CAF", formatXof(plaquette.sig.caf)],
                    ["Fonds de Roulement (FR)", formatXof(plaquette.equilibreFinancier.fondsRoulement)],
                    ["BFR", formatXof(plaquette.equilibreFinancier.bfr)],
                    ["Trésorerie Nette", formatXof(plaquette.equilibreFinancier.tresorerieNette)],
                  ],
                });
              }
              void exportStructuredPdf({
                fileName: `Rapport_Expert_${annee}.pdf`,
                title: `Rapport Expert-Comptable — Exercice ${annee}`,
                subtitle: auditData?.company?.name || plaquette?.company?.name || "Dossier Client",
                badge: "EXPERT V2.4",
                sections:
                  sections.length > 0
                    ? sections
                    : [{ type: "text", paragraphs: ["Ouvrez l'onglet Audit ou Plaquette SIG avant d'exporter pour inclure les tableaux chiffrés."] }],
              });
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Exporter PDF
          </Button>
        </div>
      </div>

      {/* Sous-navigation Expert V2.4 */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {[
          { key: "audit", label: "1. Scanner Audit OHADA (8 contrôles)", icon: ShieldCheck },
          { key: "fiscal", label: "2. Passage Fiscal (IS)", icon: Calculator },
          { key: "workpapers", label: "3. DAT, Workpapers & Circularisations", icon: ClipboardCheck },
          { key: "attestations", label: "4. Attestations SHA-256", icon: FileSignature },
          { key: "automatisation", label: "5. Pré-compta OCR, Cut-Off & Lettrage", icon: ScanLine },
          { key: "plaquette", label: "6. Plaquette SIG & Alerte Art. 664", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSubTab(item.key as SubTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "border-brand-500 bg-brand-500 text-white shadow-theme-xs"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ==================== 1. SCANNER AUDIT OHADA ==================== */}
      {subTab === "audit" && (
        <div className="space-y-4">
          {loadingAudit ? (
            <LoadingBlock label="Exécution des 8 contrôles d'audit OHADA avant clôture..." />
          ) : auditData ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Score d&apos;Audit</p>
                  <p className={`mt-1 text-2xl font-extrabold ${auditData.scoreAudit >= 80 ? "text-emerald-600" : auditData.scoreAudit >= 50 ? "text-amber-600" : "text-rose-600"}`}>
                    {auditData.scoreAudit} / 100
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Conformes</p>
                  <p className="mt-1 text-xl font-bold text-emerald-600">{auditData.synthese.conformes}</p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Alertes</p>
                  <p className="mt-1 text-xl font-bold text-amber-600">{auditData.synthese.alertes}</p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Critiques (Bloquants)</p>
                  <p className="mt-1 text-xl font-bold text-rose-600">{auditData.synthese.critiques}</p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 flex flex-col justify-between">
                  <p className="text-xs text-gray-500">Statut Clôture</p>
                  <span className={`mt-1 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${auditData.synthese.pretPourCloture ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                    {auditData.synthese.pretPourCloture ? "✓ Prêt à clôturer" : "⚠ Anomalies critiques"}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {auditData.controls.map((c: any) => (
                  <div
                    key={c.code}
                    className={`rounded-xl border p-4 ${
                      c.severite === "CRITIQUE"
                        ? "border-rose-200 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-500/5"
                        : c.severite === "ALERTE"
                          ? "border-amber-200 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-500/5"
                          : "border-emerald-200 bg-white dark:border-emerald-500/20 dark:bg-gray-900"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-gray-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-gray-700">
                          {c.code}
                        </span>
                        <span className="text-xs font-semibold text-gray-500">{c.categorie}</span>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">{c.titre}</h4>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          c.severite === "CRITIQUE"
                            ? "bg-rose-600 text-white"
                            : c.severite === "ALERTE"
                              ? "bg-amber-500 text-white"
                              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {c.severite} {c.nbOccurrences > 0 ? `(${c.nbOccurrences})` : ""}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-gray-700 dark:text-gray-300">{c.details}</p>
                    {c.statut === "ANOMALIE" && (
                      <p className="mt-1 text-xs font-medium text-brand-700 dark:text-brand-300">
                        Que faire : {c.recommandation}
                      </p>
                    )}
                    {Array.isArray(c.elements) && c.elements.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {c.elements.map((el: any, idx: number) => (
                          <span
                            key={idx}
                            className="rounded border border-gray-200 bg-white px-2 py-0.5 font-mono text-[11px] text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          >
                            {el.reference} — {el.libelle}
                            {el.montant ? ` (${formatXof(el.montant)})` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ==================== 2. PASSAGE FISCAL (IS) ==================== */}
      {subTab === "fiscal" && pfData && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Tableau de Passage : Résultat Comptable → Résultat Fiscal (IS {annee})
              </h3>
              <p className="text-xs text-gray-500">
                Résultat comptable validé : <strong>{formatXof(pfData.resultatComptableLive ?? pfData.resultatComptable)}</strong> • CA (70) : <strong>{formatXof(pfData.chiffreAffairesLive ?? pfData.chiffreAffaires)}</strong>
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={savingPf} onClick={() => handleSavePassageFiscal("BROUILLON")}>
                Enregistrer brouillon
              </Button>
              <Button size="sm" variant="primary" disabled={savingPf} onClick={() => handleSavePassageFiscal("VALIDE")}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Viser &amp; Valider l&apos;IS
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Réintégrations */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800 space-y-3">
              <h4 className="text-xs font-bold uppercase text-rose-600">
                + Réintégrations fiscales (charges non déductibles)
              </h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Libellé (ex: Amendes, amort. excédentaire)"
                  value={newReintLabel}
                  onChange={(e) => setNewReintLabel(e.target.value)}
                  className={INPUT_CLASS}
                />
                <input
                  type="number"
                  placeholder="Montant"
                  value={newReintAmt || ""}
                  onChange={(e) => setNewReintAmt(Number(e.target.value) || 0)}
                  className="w-32 h-10 rounded-lg border border-gray-300 px-2 text-xs text-right font-mono dark:border-gray-700 dark:bg-gray-900"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!newReintLabel.trim() || newReintAmt <= 0) return;
                    setReintegrations((prev) => [
                      ...prev,
                      { code: `R${prev.length + 1}`, libelle: newReintLabel.trim(), montant: newReintAmt },
                    ]);
                    setNewReintLabel("");
                    setNewReintAmt(0);
                  }}
                >
                  +
                </Button>
              </div>
              <div className="space-y-1.5 text-xs">
                {reintegrations.map((r, i) => (
                  <div key={i} className="flex items-center justify-between rounded bg-rose-50/50 px-2.5 py-1.5 dark:bg-rose-500/10">
                    <span>{r.libelle}</span>
                    <div className="flex items-center gap-2 font-mono font-bold">
                      <span>{formatXof(r.montant)}</span>
                      <button type="button" onClick={() => setReintegrations((p) => p.filter((_, idx) => idx !== i))} className="text-rose-500">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Déductions */}
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800 space-y-3">
              <h4 className="text-xs font-bold uppercase text-emerald-600">
                − Déductions fiscales (produits exonérés / abattements)
              </h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Libellé (ex: Produits exonérés, dividendes)"
                  value={newDedLabel}
                  onChange={(e) => setNewDedLabel(e.target.value)}
                  className={INPUT_CLASS}
                />
                <input
                  type="number"
                  placeholder="Montant"
                  value={newDedAmt || ""}
                  onChange={(e) => setNewDedAmt(Number(e.target.value) || 0)}
                  className="w-32 h-10 rounded-lg border border-gray-300 px-2 text-xs text-right font-mono dark:border-gray-700 dark:bg-gray-900"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!newDedLabel.trim() || newDedAmt <= 0) return;
                    setDeductions((prev) => [
                      ...prev,
                      { code: `D${prev.length + 1}`, libelle: newDedLabel.trim(), montant: newDedAmt },
                    ]);
                    setNewDedLabel("");
                    setNewDedAmt(0);
                  }}
                >
                  +
                </Button>
              </div>
              <div className="space-y-1.5 text-xs">
                {deductions.map((d, i) => (
                  <div key={i} className="flex items-center justify-between rounded bg-emerald-50/50 px-2.5 py-1.5 dark:bg-emerald-500/10">
                    <span>{d.libelle}</span>
                    <div className="flex items-center gap-2 font-mono font-bold">
                      <span>{formatXof(d.montant)}</span>
                      <button type="button" onClick={() => setDeductions((p) => p.filter((_, idx) => idx !== i))} className="text-rose-500">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Paramètres IS & Synthèse */}
          {(() => {
            const rc = pfData.resultatComptableLive ?? pfData.resultatComptable ?? 0;
            const totR = reintegrations.reduce((s, x) => s + Number(x.montant || 0), 0);
            const totD = deductions.reduce((s, x) => s + Number(x.montant || 0), 0);
            const totDef = deficits.reduce((s, x) => s + Number(x.montant || 0), 0);
            const rf = Math.max(0, rc + totR - totD - totDef);
            const isCalc = Math.round((rf * tauxIs) / 100);
            const isDu = Math.max(isCalc, imfIs);
            const solde = isDu - acomptesIs;
            return (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-800/50 text-xs">
                <div>
                  <label className="text-gray-500">Taux IS (%)</label>
                  <input type="number" value={tauxIs} onChange={(e) => setTauxIs(Number(e.target.value) || 0)} className={`mt-1 ${INPUT_CLASS}`} />
                </div>
                <div>
                  <label className="text-gray-500">Impôt Minimum (IMF)</label>
                  <input type="number" value={imfIs} onChange={(e) => setImfIs(Number(e.target.value) || 0)} className={`mt-1 ${INPUT_CLASS}`} />
                </div>
                <div>
                  <label className="text-gray-500">Acomptes IS versés</label>
                  <input type="number" value={acomptesIs} onChange={(e) => setAcomptesIs(Number(e.target.value) || 0)} className={`mt-1 ${INPUT_CLASS}`} />
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-gray-500">Résultat Fiscal / IS dû</span>
                  <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                    {formatXof(rf)} → {formatXof(isDu)}
                  </span>
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-gray-500">Solde IS à payer</span>
                  <span className={`font-mono text-base font-extrabold ${solde > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                    {formatXof(solde)}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ==================== 3. WORKPAPERS & CIRCULARISATIONS ==================== */}
      {subTab === "workpapers" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddWorkpaper}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="text-xs font-medium text-gray-600">Type</label>
              <Select2 value={wpType} onChange={(e) => setWpType(e.target.value as any)} className="mt-1 w-full rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800">
                <option value="WORKPAPER">Feuille de travail (DAT)</option>
                <option value="CIRCULARISATION">Circularisation tiers</option>
              </Select2>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Cycle OHADA</label>
              <Select2 value={wpCycle} onChange={(e) => setWpCycle(e.target.value)} className="mt-1 w-full rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800">
                {CYCLES_OHADA.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select2>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-gray-600">Titre / Objet <span className="text-rose-500">*</span></label>
              <input type="text" required value={wpTitre} onChange={(e) => setWpTitre(e.target.value)} placeholder="Ex: Rapprochement BOA 31/12 ou Circularisation Client X" className={`mt-1 ${INPUT_CLASS}`} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Solde comptable</label>
              <input type="number" value={wpSolde || ""} onChange={(e) => setWpSolde(Number(e.target.value) || 0)} className={`mt-1 ${INPUT_CLASS}`} />
            </div>
            <Button size="sm" variant="primary" type="submit">Ajouter au DAT</Button>
          </form>

          <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60">
                <tr>
                  <th className="px-4 py-2.5">Type / Cycle</th>
                  <th className="px-4 py-2.5">Feuille de travail / Tiers</th>
                  <th className="px-4 py-2.5 text-right">Solde comptable</th>
                  <th className="px-4 py-2.5">Visas (Double revue)</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {workpapers.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Aucune feuille de travail ni circularisation enregistrée pour {annee}.</td></tr>
                ) : workpapers.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {w.typeItem === "CIRCULARISATION" ? "CIRCULARISATION" : "WORKPAPER"}
                      </span>
                      <div className="mt-0.5 font-mono text-[11px] text-gray-500">{w.cycleCode}</div>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">{w.titre}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatXof(w.soldeComptable)}</td>
                    <td className="px-4 py-2.5 text-[11px]">
                      <div>Collab : <strong>{w.viseCollaborateurPar || "—"}</strong></div>
                      <div>Associé : <strong className="text-emerald-600">{w.viseAssociePar || "—"}</strong></div>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <Button size="xs" variant="outline" onClick={() => handleVisaWorkpaper(w.id, "COLLABORATEUR")}>Visa Collab</Button>
                        <Button size="xs" variant="success" onClick={() => handleVisaWorkpaper(w.id, "ASSOCIE")}>Visa Associé</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 4. ATTESTATIONS SCELLÉES SHA-256 ==================== */}
      {subTab === "attestations" && (
        <div className="space-y-4">
          <form
            onSubmit={handleEmitAttestation}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="text-xs font-medium text-gray-600">Type de mission</label>
              <Select2 value={attMission} onChange={(e) => setAttMission(e.target.value)} className="mt-1 w-full rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800">
                <option value="PRESENTATION">Mission de Présentation</option>
                <option value="EXAMEN_LIMITE">Examen Limité</option>
                <option value="AUDIT_LEGAL">Audit Légal / Commissariat</option>
              </Select2>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Expert-Comptable signataire</label>
              <input type="text" value={attSignataire} onChange={(e) => setAttSignataire(e.target.value)} placeholder="Nom de l'Associé" className={`mt-1 ${INPUT_CLASS}`} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">N° Inscription ONECCA</label>
              <input type="text" value={attOrdre} onChange={(e) => setAttOrdre(e.target.value)} placeholder="Ex: EC-0042-BJ" className={`mt-1 ${INPUT_CLASS}`} />
            </div>
            <Button size="sm" variant="primary" type="submit">
              <FileSignature className="h-3.5 w-3.5" />
              Sceller &amp; Émettre (SHA-256)
            </Button>
          </form>

          {previewAtt && (
            <div className="rounded-xl border-2 border-emerald-300 bg-white p-6 dark:border-emerald-700 dark:bg-gray-900 space-y-3">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h4 className="text-base font-bold text-gray-900 dark:text-white">
                    ATTESTATION OFFICIELLE — {previewAtt.typeMission} ({previewAtt.numeroAttestation})
                  </h4>
                  <p className="text-xs text-gray-500">Exercice {previewAtt.exerciceAnnee} • Ordre : {previewAtt.numeroOrdre}</p>
                </div>
                <Button
                  size="sm"
                  variant="brand"
                  onClick={() =>
                    void exportStructuredPdf({
                      fileName: `Attestation_${previewAtt.numeroAttestation}.pdf`,
                      title: `ATTESTATION OFFICIELLE — ${previewAtt.typeMission}`,
                      subtitle: `N° ${previewAtt.numeroAttestation} • Exercice ${previewAtt.exerciceAnnee}`,
                      badge: "SCELLÉE SHA-256",
                      meta: [
                        { label: "Signataire", value: previewAtt.signataireNom || "Expert-Comptable" },
                        { label: "N° Inscription ONECCA", value: previewAtt.numeroOrdre || "—" },
                        { label: "Total Bilan", value: formatXof(previewAtt.totalBilan) },
                        { label: "Chiffre d'Affaires", value: formatXof(previewAtt.chiffreAffaires) },
                        { label: "Résultat Net", value: formatXof(previewAtt.resultatNet) },
                        { label: "Écritures validées", value: String(previewAtt.nbEcrituresValidees) },
                      ],
                      sections: [
                        {
                          type: "text",
                          heading: "Attestation d'Expertise Comptable (SYSCOHADA)",
                          paragraphs: [
                            `Nous attestons avoir effectué la mission de ${previewAtt.typeMission} sur les états financiers SYSCOHADA arrêtés pour l'exercice ${previewAtt.exerciceAnnee}.`,
                            `Les états présentent un Total Bilan de ${formatXof(previewAtt.totalBilan)}, un Chiffre d'Affaires de ${formatXof(previewAtt.chiffreAffaires)} et un Résultat Net de ${formatXof(previewAtt.resultatNet)}.`,
                            previewAtt.reserveTexte ? `Réserves / Observations : ${previewAtt.reserveTexte}` : "Aucune réserve formulée.",
                            `Empreinte cryptographique SHA-256 : ${previewAtt.sha256Hash}`,
                          ],
                        },
                      ],
                    })
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  Exporter PDF
                </Button>
              </div>
              <p className="text-xs leading-relaxed text-gray-700 dark:text-gray-300">
                Nous attestons avoir effectué la mission de <strong>{previewAtt.typeMission}</strong> sur les états financiers SYSCOHADA arrêtés pour l&apos;exercice <strong>{previewAtt.exerciceAnnee}</strong>, présentant un Total Bilan de <strong>{formatXof(previewAtt.totalBilan)}</strong>, un Chiffre d&apos;Affaires de <strong>{formatXof(previewAtt.chiffreAffaires)}</strong> et un Résultat Net de <strong>{formatXof(previewAtt.resultatNet)}</strong> ({previewAtt.nbEcrituresValidees} écritures validées).
              </p>
              <div className="rounded-lg bg-gray-100 p-3 font-mono text-[11px] break-all dark:bg-gray-800">
                Empreinte cryptographique SHA-256 : <strong>{previewAtt.sha256Hash}</strong>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60">
                <tr>
                  <th className="px-4 py-2.5">N° Attestation</th>
                  <th className="px-4 py-2.5">Mission</th>
                  <th className="px-4 py-2.5">Signataire / Ordre</th>
                  <th className="px-4 py-2.5">Scellement SHA-256</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {attestations.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 font-mono font-bold">{a.numeroAttestation}</td>
                    <td className="px-4 py-2.5">{a.typeMission} ({a.exerciceAnnee})</td>
                    <td className="px-4 py-2.5">{a.signataireNom} • {a.numeroOrdre}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">{String(a.sha256Hash).slice(0, 24)}…</td>
                    <td className="px-4 py-2.5 text-right">
                      <Button size="xs" variant="outline" onClick={() => setPreviewAtt(a)}>Afficher</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 5. PRÉ-COMPTA OCR, CUT-OFF & LETTRAGE ==================== */}
      {subTab === "automatisation" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Pré-compta OCR */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ScanLine className="h-4 w-4 text-brand-500" />
              Boîte de Dépôt &amp; Pré-comptabilisation OCR (1-clic)
            </h3>
            <form onSubmit={handleAddPiece} className="space-y-2.5">
              <textarea
                rows={2}
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                placeholder="Collez le texte OCR d'une facture (ex: FACTURE FAC-2026-09 IFU 3201800012345 TTC: 118000 TVA: 18000) ou renseignez ci-dessous..."
                className="w-full rounded-lg border border-gray-300 p-2.5 text-xs dark:border-gray-700 dark:bg-gray-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Fournisseur" value={ocrFournisseur} onChange={(e) => setOcrFournisseur(e.target.value)} className={INPUT_CLASS} />
                <input type="text" placeholder="N° Facture" value={ocrNumFac} onChange={(e) => setOcrNumFac(e.target.value)} className={INPUT_CLASS} />
                <input type="number" placeholder="Montant HT" value={ocrHt || ""} onChange={(e) => setOcrHt(Number(e.target.value) || 0)} className={INPUT_CLASS} />
                <input type="number" placeholder="Montant TVA" value={ocrTva || ""} onChange={(e) => setOcrTva(Number(e.target.value) || 0)} className={INPUT_CLASS} />
              </div>
              <div className="flex items-center gap-2">
                <input type="text" placeholder="Compte charge (ex: 6011)" value={ocrCompteCharge} onChange={(e) => setOcrCompteCharge(e.target.value)} className={INPUT_CLASS} />
                <Button size="sm" variant="primary" type="submit">Déposer &amp; Extraire</Button>
              </div>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {pieces.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-2.5 text-xs dark:border-gray-800">
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">{p.fournisseurNom} {p.numeroFacture ? `(${p.numeroFacture})` : ""}</div>
                    <div className="text-[11px] text-gray-500">TTC : {formatXof(p.montantTtc)} • Compte {p.compteChargeNumero}</div>
                  </div>
                  {p.statut === "COMPTABILISEE" ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Comptabilisée</span>
                  ) : (
                    <Button size="xs" variant="success" onClick={() => handleComptabiliserPiece(p.id)}>Comptabiliser 1-clic</Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Assistant Cut-Off + Règles bancaires + Lettrage */}
          <div className="space-y-5">
            <form onSubmit={handleGenerateCutoff} className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Assistant Cut-Off &amp; Extourne Auto au 01/01/N+1
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <Select2 value={cutType} onChange={(e) => setCutType(e.target.value as any)} className="rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800">
                  <option value="CCA">CCA — Charge constatée d&apos;avance (476)</option>
                  <option value="PCA">PCA — Produit constaté d&apos;avance (477)</option>
                  <option value="FNP">FNP — Facture non parvenue (4081)</option>
                  <option value="FAE">FAE — Facture à établir (4181)</option>
                  <option value="PROVISION_CLIENT">Provision créance douteuse (491)</option>
                </Select2>
                <input type="number" required placeholder="Montant FCFA" value={cutMontant || ""} onChange={(e) => setCutMontant(Number(e.target.value) || 0)} className={INPUT_CLASS} />
                <input type="text" placeholder="Compte contrepartie (ex: 616 / 706)" value={cutContrepartie} onChange={(e) => setCutContrepartie(e.target.value)} className={INPUT_CLASS} />
                <input type="text" placeholder="Libellé régularisation" value={cutLibelle} onChange={(e) => setCutLibelle(e.target.value)} className={INPUT_CLASS} />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                  <input type="checkbox" checked={cutExtourne} onChange={(e) => setCutExtourne(e.target.checked)} />
                  Générer l&apos;extourne automatique au 01/01/N+1
                </label>
                <Button size="sm" variant="primary" type="submit">Générer Cut-Off</Button>
              </div>
            </form>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Règles Bancaires &amp; Lettrage Auto (401/411)
                </h3>
                <Button size="sm" variant="outline" disabled={runningLettrage} onClick={handleRunLettrageAuto}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {runningLettrage ? "Lettrage..." : "Lettrer 401/411 en masse"}
                </Button>
              </div>
              <form onSubmit={handleAddRegle} className="grid grid-cols-4 gap-2">
                <input type="text" placeholder="Mot-clé (ex: SBEE)" value={regMotCle} onChange={(e) => setRegMotCle(e.target.value)} className={INPUT_CLASS} />
                <Select2 value={regSens} onChange={(e) => setRegSens(e.target.value)} className="rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800">
                  <option value="DEBIT">Débit</option>
                  <option value="CREDIT">Crédit</option>
                </Select2>
                <input type="text" placeholder="Compte (6052)" value={regCompte} onChange={(e) => setRegCompte(e.target.value)} className={INPUT_CLASS} />
                <Button size="sm" variant="outline" type="submit">+ Règle</Button>
              </form>
              <div className="space-y-1.5 text-xs">
                {regles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded bg-gray-50 px-2.5 py-1.5 dark:bg-gray-800/50">
                    <span>Si libellé contient <strong>« {r.motCle} »</strong> ({r.sens}) → Compte <strong>{r.compteNumero}</strong></span>
                    <button
                      type="button"
                      onClick={async () => {
                        await authorizedFetch(`/cabinet/expert/regles-bancaires/${r.id}`, { method: "DELETE" });
                        await loadAutomatisation(companyId);
                      }}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 6. PLAQUETTE SIG & ALERTE OHADA ART. 664 ==================== */}
      {subTab === "plaquette" && (
        <div className="space-y-4">
          {loadingPlaquette ? (
            <LoadingBlock label="Calcul des SIG, CAF, FR/BFR/TN et contrôle OHADA Art. 664..." />
          ) : plaquette ? (
            <>
              <div
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  plaquette.alerteLegale.art664OhadaDeclenchee
                    ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200"
                    : "border-emerald-200 bg-emerald-50/60 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
                }`}
              >
                {plaquette.alerteLegale.art664OhadaDeclenchee ? (
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                )}
                <div className="text-xs font-medium">{plaquette.alerteLegale.message}</div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 space-y-2.5">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    Soldes Intermédiaires de Gestion (SIG SYSCOHADA — {plaquette.exerciceAnnee})
                  </h4>
                  {[
                    ["Chiffre d'Affaires (70)", plaquette.sig.chiffreAffaires],
                    ["Marge Commerciale", plaquette.sig.margeCommerciale],
                    ["Valeur Ajoutée (VA)", plaquette.sig.valeurAjoutee],
                    ["Excédent Brut d'Exploitation (EBE)", plaquette.sig.ebe],
                    ["Résultat d'Exploitation", plaquette.sig.resultatExploitation],
                    ["Résultat Financier", plaquette.sig.resultatFinancier],
                    ["Résultat Net de l'Exercice", plaquette.sig.resultatNet],
                    ["Capacité d'Autofinancement (CAF)", plaquette.sig.caf],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="flex justify-between border-b border-gray-100 py-1.5 text-xs dark:border-gray-800">
                      <span className="text-gray-600 dark:text-gray-300">{label}</span>
                      <span className="font-mono font-bold text-gray-900 dark:text-white">{formatXof(Number(val))}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 space-y-2.5">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                    Équilibre Financier &amp; Délais de Rotation
                  </h4>
                  {[
                    ["Capitaux Propres", formatXof(plaquette.equilibreFinancier.capitauxPropres)],
                    ["Fonds de Roulement (FR)", formatXof(plaquette.equilibreFinancier.fondsRoulement)],
                    ["Besoin en Fonds de Roulement (BFR)", formatXof(plaquette.equilibreFinancier.bfr)],
                    ["Trésorerie Nette (FR − BFR)", formatXof(plaquette.equilibreFinancier.tresorerieNette)],
                    ["Délai moyen règlement clients (DSO)", `${plaquette.equilibreFinancier.dsoJours} jours`],
                    ["Délai moyen règlement fournisseurs (DPO)", `${plaquette.equilibreFinancier.dpoJours} jours`],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="flex justify-between border-b border-gray-100 py-1.5 text-xs dark:border-gray-800">
                      <span className="text-gray-600 dark:text-gray-300">{label}</span>
                      <span className="font-mono font-bold text-gray-900 dark:text-white">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
