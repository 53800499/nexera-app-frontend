"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  Building2,
  Download,
  FileCheck2,
  FolderArchive,
  GitBranch,
  Printer,
  Scale,
  ShieldCheck,
  TrendingUp,
  Upload,
} from "lucide-react";
import { RequireCabinetAccess } from "./RequireCabinetAccess";
import { CabinetPageHeader } from "./CabinetPageHeader";
import { CabinetExpertEngineView } from "./CabinetExpertEngineView";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { useLinkedCompanies } from "../hooks/useLinkedCompanies";
import { enterOwnCabinetInternalWorkspace } from "../utils/cabinetWorkspaceSwitch";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const formatXof = (val?: number | null) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

const RUBRIQUES_PERMANENTES = [
  "STATUTS",
  "RCCM",
  "IFU",
  "BAUX_COMMERCIAUX",
  "CONTRATS_EMPRUNT",
  "PV_ASSEMBLEES",
  "ORGANIGRAMME",
  "AUTRE",
];

type TabKey =
  | "expert"
  | "rentabilite"
  | "groupes"
  | "permanent"
  | "juridique"
  | "modeles"
  | "reprise";

export function CabinetSuiteView() {
  const { showResult } = useActionFeedback();
  const cabinetTenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryClient = useQueryClient();
  const { companiesQuery } = useLinkedCompanies();
  const companies = companiesQuery.data ?? [];

  const [activeTab, setActiveTab] = useState<TabKey>("expert");
  const [switchingOwn, setSwitchingOwn] = useState(false);

  // --- Onglet 1 : Rentabilité, Balance âgée & Config e-MECeF ---
  const [emecefCfg, setEmecefCfg] = useState<any>({
    nim: "",
    ifuCabinet: "",
    apiToken: "",
    mode: "SANDBOX",
    tauxHoraireDefaut: 25000,
    coutHoraireDefaut: 10000,
  });

  // --- Onglet 2 : Groupes & Consolidation ---
  const [newGrpCode, setNewGrpCode] = useState("");
  const [newGrpNom, setNewGrpNom] = useState("");
  const [newGrpHolding, setNewGrpHolding] = useState("");
  const [selectedGroupeId, setSelectedGroupeId] = useState("");
  const [addMemberCompanyId, setAddMemberCompanyId] = useState("");
  const [addMemberRole, setAddMemberRole] = useState("FILIALE");
  const [addMemberTaux, setAddMemberTaux] = useState(100);
  const [consolidation, setConsolidation] = useState<any>(null);

  // --- Onglet 3 : Dossier Permanent ---
  const [permCompanyId, setPermCompanyId] = useState("");
  const [permRubrique, setPermRubrique] = useState("STATUTS");
  const [permTitre, setPermTitre] = useState("");
  const [permRef, setPermRef] = useState("");
  const [permDate, setPermDate] = useState("");

  // --- Onglet 4 : Secrétariat Juridique (AGO) ---
  const [agoCompanyId, setAgoCompanyId] = useState("");
  const [agoAnnee, setAgoAnnee] = useState(new Date().getFullYear() - 1);
  const [agoResultat, setAgoResultat] = useState(0);
  const [agoReserve, setAgoReserve] = useState(0);
  const [agoDividendes, setAgoDividendes] = useState(0);
  const [agoPresident, setAgoPresident] = useState("");
  const [previewAgo, setPreviewAgo] = useState<any>(null);

  // --- Onglet 5 : Modèles Lettres de Mission & Attestations OECCA ---
  const [docType, setDocType] = useState<"LETTRE_MISSION" | "ATTESTATION_COMPTES" | "ATTESTATION_FISCALE">("LETTRE_MISSION");
  const [docCompanyId, setDocCompanyId] = useState("");
  const [docExercice, setDocExercice] = useState(String(new Date().getFullYear() - 1));
  const [docHonoraire, setDocHonoraire] = useState("1 500 000 FCFA HT / an");

  // --- Onglet 6 : Reprise Balance N-1 ---
  const [repriseCompanyId, setRepriseCompanyId] = useState("");
  const [repriseLines, setRepriseLines] = useState<
    Array<{ numeroCompte: string; libelle: string; debit: number; credit: number }>
  >([]);
  const [repriseSubmitting, setRepriseSubmitting] = useState(false);

  const hasCabinet = cabinetTenantId !== "anonymous";

  const tab1Query = useQuery<{ rent: any; bal: any; cfg: any }>({
    queryKey: TENANT_QUERY_KEYS.cabinetSuiteTab1(cabinetTenantId),
    queryFn: async () => {
      const [rent, bal, cfg] = await Promise.all([
        authorizedFetch("/cabinet/suite/rentabilite"),
        authorizedFetch("/cabinet/suite/honoraires/balance-agee"),
        authorizedFetch("/cabinet/suite/emecef-config"),
      ]);
      return { rent, bal, cfg };
    },
    enabled: hasCabinet && activeTab === "rentabilite",
  });
  const rentabilite = tab1Query.data?.rent ?? null;
  const balanceAgee = tab1Query.data?.bal ?? null;
  const loadingTab1 = tab1Query.isLoading;

  useEffect(() => {
    if (tab1Query.data?.cfg) setEmecefCfg(tab1Query.data.cfg);
  }, [tab1Query.data?.cfg]);

  const groupesQuery = useQuery<any[]>({
    queryKey: TENANT_QUERY_KEYS.cabinetSuiteGroupes(cabinetTenantId),
    queryFn: async () => {
      const list = await authorizedFetch<any[]>("/cabinet/suite/groupes");
      return Array.isArray(list) ? list : [];
    },
    enabled: hasCabinet && activeTab === "groupes",
  });
  const groupes = groupesQuery.data ?? [];

  const permanentQuery = useQuery<any[]>({
    queryKey: TENANT_QUERY_KEYS.cabinetSuitePermanent(cabinetTenantId, permCompanyId || "ALL"),
    queryFn: async () => {
      const q = permCompanyId ? `?companyTenantId=${encodeURIComponent(permCompanyId)}` : "";
      const list = await authorizedFetch<any[]>(`/cabinet/suite/dossier-permanent${q}`);
      return Array.isArray(list) ? list : [];
    },
    enabled: hasCabinet && activeTab === "permanent",
  });
  const permDocs = permanentQuery.data ?? [];

  const assembleesQuery = useQuery<any[]>({
    queryKey: TENANT_QUERY_KEYS.cabinetSuiteJuridique(cabinetTenantId),
    queryFn: async () => {
      const list = await authorizedFetch<any[]>("/cabinet/suite/juridique");
      return Array.isArray(list) ? list : [];
    },
    enabled: hasCabinet && activeTab === "juridique",
  });
  const assemblees = assembleesQuery.data ?? [];

  const loadTab1 = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetSuiteTab1(cabinetTenantId),
    });
  };
  const loadGroupes = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetSuiteGroupes(cabinetTenantId),
    });
  };
  const loadPermanent = async (cid?: string) => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetSuitePermanent(cabinetTenantId, cid || permCompanyId || "ALL"),
    });
  };
  const loadAssemblees = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.cabinetSuiteJuridique(cabinetTenantId),
    });
  };

  const handleEnterOwnWorkspace = async () => {
    setSwitchingOwn(true);
    try {
      await enterOwnCabinetInternalWorkspace();
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Bascule impossible",
        message: err?.message || "Impossible d'ouvrir l'espace de gestion interne du cabinet.",
      });
    } finally {
      setSwitchingOwn(false);
    }
  };

  const handleSaveEmecefConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authorizedFetch("/cabinet/suite/emecef-config", {
        method: "PUT",
        body: JSON.stringify(emecefCfg),
      });
      await loadTab1();
      await showResult({
        variant: "success",
        title: "Paramètres enregistrés",
        message: "La configuration e-MECeF et les taux horaires du cabinet ont été mis à jour.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Erreur",
        message: err?.message || "Impossible de sauvegarder la configuration.",
      });
    }
  };

  const handleRelancerHonoraires = async () => {
    try {
      const res = await authorizedFetch<{ message: string }>(
        "/cabinet/suite/honoraires/relancer-echues",
        { method: "POST" },
      );
      await loadTab1();
      await showResult({
        variant: "success",
        title: "Relances honoraires effectuées",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Relance impossible",
        message: err?.message || "Erreur lors de la relance des honoraires.",
      });
    }
  };

  const handleCreateGroupe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGrpCode.trim() || !newGrpNom.trim()) return;
    try {
      await authorizedFetch("/cabinet/suite/groupes", {
        method: "POST",
        body: JSON.stringify({
          code: newGrpCode.trim().toUpperCase(),
          nom: newGrpNom.trim(),
          holdingTenantId: newGrpHolding || undefined,
        }),
      });
      setNewGrpCode("");
      setNewGrpNom("");
      setNewGrpHolding("");
      await loadGroupes();
      await showResult({
        variant: "success",
        title: "Groupe créé",
        message: "Vous pouvez désormais rattacher des filiales et lancer la consolidation.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Création impossible",
        message: err?.message || "Erreur lors de la création du groupe.",
      });
    }
  };

  const handleAddMembre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupeId || !addMemberCompanyId) return;
    try {
      await authorizedFetch(`/cabinet/suite/groupes/${selectedGroupeId}/membres`, {
        method: "POST",
        body: JSON.stringify({
          companyTenantId: addMemberCompanyId,
          roleGroupe: addMemberRole,
          tauxDetention: Number(addMemberTaux) || 100,
        }),
      });
      await loadGroupes();
      await handleLoadConsolidation(selectedGroupeId);
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Rattachement impossible",
        message: err?.message || "Erreur lors du rattachement.",
      });
    }
  };

  const handleLoadConsolidation = async (gid: string) => {
    setSelectedGroupeId(gid);
    try {
      const res = await authorizedFetch(`/cabinet/suite/groupes/${gid}/consolidation`);
      setConsolidation(res);
    } catch {
      setConsolidation(null);
    }
  };

  const handleCreatePermDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permCompanyId || !permTitre.trim()) return;
    try {
      await authorizedFetch("/cabinet/suite/dossier-permanent", {
        method: "POST",
        body: JSON.stringify({
          companyTenantId: permCompanyId,
          rubrique: permRubrique,
          titre: permTitre.trim(),
          reference: permRef.trim() || undefined,
          dateDocument: permDate || undefined,
        }),
      });
      setPermTitre("");
      setPermRef("");
      setPermDate("");
      await loadPermanent(permCompanyId);
      await showResult({
        variant: "success",
        title: "Document classé",
        message: "La pièce a été ajoutée au Dossier Permanent du client.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Ajout impossible",
        message: err?.message || "Erreur lors du classement.",
      });
    }
  };

  const handleCreateAssemblee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agoCompanyId) return;
    try {
      await authorizedFetch("/cabinet/suite/juridique", {
        method: "POST",
        body: JSON.stringify({
          companyTenantId: agoCompanyId,
          exerciceAnnee: Number(agoAnnee),
          resultatNet: Number(agoResultat) || 0,
          reserveLegale: Number(agoReserve) || 0,
          dividendes: Number(agoDividendes) || 0,
          reportANouveau:
            (Number(agoResultat) || 0) -
            (Number(agoReserve) || 0) -
            (Number(agoDividendes) || 0),
          presidentSeance: agoPresident.trim() || undefined,
        }),
      });
      setAgoPresident("");
      await loadAssemblees();
      await showResult({
        variant: "success",
        title: "AGO planifiée",
        message: "L'assemblée générale annuelle a été enregistrée avec échéance légale OHADA (+6 mois).",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Enregistrement impossible",
        message: err?.message || "Erreur lors de la création de l'AGO.",
      });
    }
  };

  const handleParseBalanceCsv = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      const rows = content.split(/\r?\n/).filter((r) => r.trim().length > 0);
      const parsed: Array<{ numeroCompte: string; libelle: string; debit: number; credit: number }> = [];
      for (let i = 1; i < rows.length; i++) {
        const sep = rows[i].includes(";") ? ";" : ",";
        const cols = rows[i].split(sep).map((c) => c.replace(/^"|"$/g, "").trim());
        if (cols.length < 3 || !cols[0]) continue;
        parsed.push({
          numeroCompte: cols[0].toUpperCase(),
          libelle: cols[1] || `Compte ${cols[0]}`,
          debit: Number(String(cols[2] || "0").replace(/\s/g, "").replace(",", ".")) || 0,
          credit: Number(String(cols[3] || "0").replace(/\s/g, "").replace(",", ".")) || 0,
        });
      }
      setRepriseLines(parsed);
    };
    reader.readAsText(file);
  };

  const handleImportBalance = async () => {
    if (!repriseCompanyId || repriseLines.length < 2) return;
    setRepriseSubmitting(true);
    try {
      const res = await authorizedFetch<{ message: string }>(
        `/cabinet/suite/dossiers/${repriseCompanyId}/import-balance`,
        {
          method: "POST",
          body: JSON.stringify({ lignes: repriseLines }),
        },
      );
      setRepriseLines([]);
      await showResult({
        variant: "success",
        title: "Reprise de balance réussie",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Import impossible",
        message: err?.message || "Erreur lors de l'import de la balance N-1.",
      });
    } finally {
      setRepriseSubmitting(false);
    }
  };

  const getCompanyName = (id: string) =>
    companies.find((c) => c.id === id)?.name || id.slice(0, 8);

  const selectedDocCompany = companies.find((c) => c.id === docCompanyId);

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <CabinetPageHeader
          pageTitle="Suite Cabinet Expert"
          heading="Suite Cabinet Expert OHADA — Gestion Interne, Groupes & Accessoires"
          description="Pilotage interne du cabinet, rentabilité par dossier, consolidation multi-sociétés, dossier permanent, secrétariat juridique AGO, attestations OECCA et reprise de balance N-1."
          icon={<Building2 className="w-5 h-5" />}
          actions={
            <Button
              size="sm"
              variant="primary"
              disabled={switchingOwn}
              onClick={handleEnterOwnWorkspace}
            >
              {switchingOwn
                ? "Ouverture..."
                : "Mon Cabinet (Compta / Paie interne) →"}
            </Button>
          }
        />

        {/* Onglets */}
        <div className="border-b border-gray-200 dark:border-gray-800 print:hidden">
          <nav className="-mb-px flex flex-wrap gap-4">
            {[
              { key: "expert", label: "Moteur Expert V2.4 (Audit, IS, DAT, Cut-Off, Plaquette)", icon: ShieldCheck },
              { key: "rentabilite", label: "Rentabilité, Honoraires & e-MECeF", icon: TrendingUp },
              { key: "groupes", label: "Groupes & Consolidation", icon: GitBranch },
              { key: "permanent", label: "Dossier Permanent", icon: FolderArchive },
              { key: "juridique", label: "Secrétariat Juridique (AGO)", icon: Scale },
              { key: "modeles", label: "Lettres & Attestations OECCA", icon: FileCheck2 },
              { key: "reprise", label: "Reprise Balance N-1", icon: Upload },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key as TabKey)}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs sm:text-sm font-medium transition ${
                    activeTab === t.key
                      ? "border-brand-500 text-brand-600 dark:text-brand-400"
                      : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* ==================== ONGLET 0 : MOTEUR EXPERT V2.4 ==================== */}
        {activeTab === "expert" && (
          <CabinetExpertEngineView companies={companies} />
        )}

        {/* ==================== ONGLET 1 : RENTABILITÉ & e-MECeF ==================== */}
        {activeTab === "rentabilite" && (
          <div className="space-y-6">
            {loadingTab1 ? (
              <LoadingBlock label="Calcul de la rentabilité et de la balance âgée..." />
            ) : (
              <>
                {/* Balance âgée honoraires */}
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                        Recouvrement &amp; Balance Âgée des Honoraires
                      </h2>
                      <p className="text-xs text-gray-500">
                        {balanceAgee?.buckets?.nbImpayees || 0} note(s) en attente de règlement
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={handleRelancerHonoraires}>
                      <BellRing className="h-3.5 w-3.5" />
                      Relancer les honoraires échus (&gt; 30j)
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/40">
                      <p className="text-gray-500">Total Impayé</p>
                      <p className="mt-1 font-mono text-base font-bold text-gray-900 dark:text-white">
                        {formatXof(balanceAgee?.buckets?.totalImpaye)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50/60 p-3 dark:bg-emerald-500/10">
                      <p className="text-gray-500">0 – 30 jours</p>
                      <p className="mt-1 font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                        {formatXof(balanceAgee?.buckets?.j0_30)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-amber-50/60 p-3 dark:bg-amber-500/10">
                      <p className="text-gray-500">31 – 60 jours</p>
                      <p className="mt-1 font-mono text-base font-bold text-amber-700 dark:text-amber-300">
                        {formatXof(balanceAgee?.buckets?.j31_60)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-rose-50/60 p-3 dark:bg-rose-500/10">
                      <p className="text-gray-500">&gt; 60 jours (Critique)</p>
                      <p className="mt-1 font-mono text-base font-bold text-rose-700 dark:text-rose-300">
                        {formatXof(balanceAgee?.buckets?.plus60)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Rentabilité par dossier */}
                <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
                  <div className="border-b border-gray-100 p-4 dark:border-gray-800">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                      Rentabilité par Dossier Client (Temps × Coût horaire vs Honoraires facturés)
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
                        <tr>
                          <th className="px-4 py-2.5">Dossier Client</th>
                          <th className="px-4 py-2.5 text-right">Heures (Fact.)</th>
                          <th className="px-4 py-2.5 text-right">Coût Interne</th>
                          <th className="px-4 py-2.5 text-right">Honoraires HT</th>
                          <th className="px-4 py-2.5 text-right">Marge Nette</th>
                          <th className="px-4 py-2.5 text-center">Taux Marge</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {(rentabilite?.parDossier || []).map((d: any) => (
                          <tr key={d.mandatId}>
                            <td className="px-4 py-2.5 font-semibold text-gray-900 dark:text-white">
                              {d.companyName}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono">
                              {d.heuresTotales} h ({d.heuresFacturables} h)
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-gray-600">
                              {formatXof(d.coutInterne)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold">
                              {formatXof(d.honorairesFacturesHt)}
                            </td>
                            <td
                              className={`px-4 py-2.5 text-right font-mono font-bold ${
                                d.margeNette >= 0 ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {formatXof(d.margeNette)}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              {d.tauxMarge !== null ? `${d.tauxMarge}%` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Paramètres e-MECeF Cabinet & Taux horaires */}
                <form
                  onSubmit={handleSaveEmecefConfig}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-4 text-xs"
                >
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Paramètres e-MECeF DGI du Cabinet &amp; Coûts Horaires
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-medium mb-1">IFU du Cabinet</label>
                      <input
                        type="text"
                        value={emecefCfg.ifuCabinet || ""}
                        onChange={(e) => setEmecefCfg({ ...emecefCfg, ifuCabinet: e.target.value })}
                        placeholder="3202..."
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">NIM e-MECeF</label>
                      <input
                        type="text"
                        value={emecefCfg.nim || ""}
                        onChange={(e) => setEmecefCfg({ ...emecefCfg, nim: e.target.value })}
                        placeholder="IN0100..."
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Mode API DGI</label>
                      <Select2
                        value={emecefCfg.mode || "SANDBOX"}
                        onValueChange={(v) => setEmecefCfg({ ...emecefCfg, mode: v })}
                      >
                        <option value="SANDBOX">Sandbox (Test DGI)</option>
                        <option value="PRODUCTION">Production (DGI Live)</option>
                      </Select2>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Jeton API e-MECeF</label>
                      <input
                        type="password"
                        value={emecefCfg.apiToken || ""}
                        onChange={(e) => setEmecefCfg({ ...emecefCfg, apiToken: e.target.value })}
                        placeholder="Token JWT DGI..."
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Taux Horaire Facturation (FCFA)</label>
                      <input
                        type="number"
                        value={emecefCfg.tauxHoraireDefaut || 0}
                        onChange={(e) =>
                          setEmecefCfg({ ...emecefCfg, tauxHoraireDefaut: Number(e.target.value) })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Coût Horaire Interne (FCFA)</label>
                      <input
                        type="number"
                        value={emecefCfg.coutHoraireDefaut || 0}
                        onChange={(e) =>
                          setEmecefCfg({ ...emecefCfg, coutHoraireDefaut: Number(e.target.value) })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button size="sm" variant="primary" type="submit">
                      Enregistrer la configuration cabinet
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}

        {/* ==================== ONGLET 2 : GROUPES & CONSOLIDATION ==================== */}
        {activeTab === "groupes" && (
          <div className="space-y-6 text-xs">
            <form
              onSubmit={handleCreateGroupe}
              className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block font-medium mb-1">
                  Code Groupe <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newGrpCode}
                  onChange={(e) => setNewGrpCode(e.target.value.toUpperCase())}
                  placeholder="GRP-01"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Nom du Groupe <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newGrpNom}
                  onChange={(e) => setNewGrpNom(e.target.value)}
                  placeholder="Groupe Atlantique SA"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Société Holding (optionnel)</label>
                <Select2 value={newGrpHolding} onValueChange={setNewGrpHolding}>
                  <option value="">Aucune</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select2>
              </div>
              <Button size="sm" variant="primary" type="submit">
                Créer le Groupe
              </Button>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                {groupes.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleLoadConsolidation(g.id)}
                    className={`w-full text-left rounded-xl border p-4 transition ${
                      selectedGroupeId === g.id
                        ? "border-brand-400 bg-brand-50/70 dark:border-brand-500/40 dark:bg-brand-500/10"
                        : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                    }`}
                  >
                    <p className="font-bold text-gray-900 dark:text-white">
                      {g.code} — {g.nom}
                    </p>
                    <p className="text-gray-500 mt-0.5">{g.membres?.length || 0} société(s) liée(s)</p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-2 space-y-4">
                {selectedGroupeId && (
                  <form
                    onSubmit={handleAddMembre}
                    className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-4 gap-2 items-end"
                  >
                    <div className="sm:col-span-2">
                      <label className="block font-medium mb-1">Rattacher une société</label>
                      <Select2 value={addMemberCompanyId} onValueChange={setAddMemberCompanyId}>
                        <option value="">Choisir une entreprise...</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select2>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">% Détention</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={addMemberTaux}
                        onChange={(e) => setAddMemberTaux(Number(e.target.value))}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <Button size="sm" variant="primary" type="submit">
                      Ajouter
                    </Button>
                  </form>
                )}

                {consolidation && (
                  <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      Consolidation Multi-Sociétés — {consolidation.groupe.nom}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/50">
                          <tr>
                            <th className="px-3 py-2">Société</th>
                            <th className="px-3 py-2 text-right">Produits (Cl.7)</th>
                            <th className="px-3 py-2 text-right">Charges (Cl.6)</th>
                            <th className="px-3 py-2 text-right">Résultat</th>
                            <th className="px-3 py-2 text-right">Trésorerie</th>
                            <th className="px-3 py-2 text-right">Intragroupe (451/181)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {consolidation.entities.map((e: any) => (
                            <tr key={e.companyTenantId}>
                              <td className="px-3 py-2 font-semibold">
                                {e.companyName} ({e.tauxDetention}%)
                              </td>
                              <td className="px-3 py-2 text-right font-mono">{formatXof(e.produits)}</td>
                              <td className="px-3 py-2 text-right font-mono">{formatXof(e.charges)}</td>
                              <td className="px-3 py-2 text-right font-mono font-bold">
                                {formatXof(e.resultat)}
                              </td>
                              <td className="px-3 py-2 text-right font-mono">{formatXof(e.tresorerie)}</td>
                              <td className="px-3 py-2 text-right font-mono text-amber-600">
                                {formatXof(e.intragroupe451_181)}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-brand-50/60 font-bold dark:bg-brand-500/10">
                            <td className="px-3 py-2">TOTAL CONSOLIDÉ</td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatXof(consolidation.totaux.produits)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatXof(consolidation.totaux.charges)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatXof(consolidation.totaux.resultat)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatXof(consolidation.totaux.tresorerie)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-amber-700">
                              {formatXof(consolidation.totaux.intragroupeAElider)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 3 : DOSSIER PERMANENT ==================== */}
        {activeTab === "permanent" && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={handleCreatePermDoc}
              className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block font-medium mb-1">
                  Dossier Client <span className="text-rose-500">*</span>
                </label>
                <Select2
                  value={permCompanyId}
                  onValueChange={(v) => {
                    setPermCompanyId(v);
                    void loadPermanent(v || undefined);
                  }}
                >
                  <option value="">Sélectionner...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Rubrique</label>
                <Select2 value={permRubrique} onValueChange={setPermRubrique}>
                  {RUBRIQUES_PERMANENTES.map((r) => (
                    <option key={r} value={r}>
                      {r.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Titre du document <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={permTitre}
                  onChange={(e) => setPermTitre(e.target.value)}
                  placeholder="Statuts mis à jour 2026"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Référence / Date</label>
                <input
                  type="text"
                  value={permRef}
                  onChange={(e) => setPermRef(e.target.value)}
                  placeholder="RCCM RB/COT/..."
                  className={INPUT_CLASS}
                />
              </div>
              <Button size="sm" variant="primary" type="submit">
                Classer au Dossier
              </Button>
            </form>

            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden dark:border-gray-800 dark:bg-gray-900">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/50">
                  <tr>
                    <th className="px-4 py-2.5">Client</th>
                    <th className="px-4 py-2.5">Rubrique</th>
                    <th className="px-4 py-2.5">Document</th>
                    <th className="px-4 py-2.5">Référence</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {permDocs.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-2.5 font-semibold">{getCompanyName(d.companyTenantId)}</td>
                      <td className="px-4 py-2.5">{d.rubrique.replace(/_/g, " ")}</td>
                      <td className="px-4 py-2.5 font-medium">{d.titre}</td>
                      <td className="px-4 py-2.5 font-mono text-gray-500">{d.reference || "—"}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await authorizedFetch(`/cabinet/suite/dossier-permanent/${d.id}`, {
                              method: "DELETE",
                            });
                            await loadPermanent(permCompanyId || undefined);
                          }}
                          className="text-rose-600 hover:underline"
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 4 : SECRÉTARIAT JURIDIQUE AGO ==================== */}
        {activeTab === "juridique" && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={handleCreateAssemblee}
              className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end print:hidden"
            >
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">
                  Dossier Client <span className="text-rose-500">*</span>
                </label>
                <Select2 value={agoCompanyId} onValueChange={setAgoCompanyId}>
                  <option value="">Sélectionner...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Exercice</label>
                <input
                  type="number"
                  value={agoAnnee}
                  onChange={(e) => setAgoAnnee(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Résultat Net</label>
                <input
                  type="number"
                  value={agoResultat}
                  onChange={(e) => setAgoResultat(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Dividendes</label>
                <input
                  type="number"
                  value={agoDividendes}
                  onChange={(e) => setAgoDividendes(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <Button size="sm" variant="primary" type="submit">
                Planifier AGO
              </Button>
            </form>

            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden dark:border-gray-800 dark:bg-gray-900 print:hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/50">
                  <tr>
                    <th className="px-4 py-2.5">Société</th>
                    <th className="px-4 py-2.5">Exercice</th>
                    <th className="px-4 py-2.5">Date limite OHADA</th>
                    <th className="px-4 py-2.5 text-right">Résultat Net</th>
                    <th className="px-4 py-2.5 text-right">Dividendes</th>
                    <th className="px-4 py-2.5 text-right">PV AGO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {assemblees.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-2.5 font-semibold">{getCompanyName(a.companyTenantId)}</td>
                      <td className="px-4 py-2.5 font-mono">{a.exerciceAnnee}</td>
                      <td className="px-4 py-2.5 font-mono">
                        {new Date(a.dateLimiteAgo).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatXof(a.resultatNet)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatXof(a.dividendes)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setPreviewAgo(a)}
                          className="inline-flex items-center gap-1 text-brand-600 hover:underline font-medium"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Générer PV
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {previewAgo && (
              <div className="rounded-xl border border-gray-300 bg-white p-6 space-y-4 text-sm text-gray-900">
                <div className="flex items-center justify-between print:hidden">
                  <span className="font-bold text-brand-600">Aperçu PV d&apos;AGO (Prêt à imprimer)</span>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      void exportStructuredPdf({
                        fileName: `PV_AGO_${previewAgo.exerciceAnnee}.pdf`,
                        title: `Procès-Verbal d'Assemblée Générale Ordinaire — Exercice ${previewAgo.exerciceAnnee}`,
                        subtitle: getCompanyName(previewAgo.companyTenantId),
                        badge: "AUSCGIE OHADA",
                        sections: [
                          {
                            type: "text",
                            heading: "Résolutions adoptées",
                            paragraphs: [
                              `Société : ${getCompanyName(previewAgo.companyTenantId)}`,
                              `Résolution 1 (Approbation des comptes) : L'Assemblée approuve les états financiers SYSCOHADA de l'exercice clos le ${new Date(previewAgo.dateCloture).toLocaleDateString("fr-FR")} faisant apparaître un résultat net de ${formatXof(previewAgo.resultatNet)}.`,
                              `Résolution 2 (Affectation du résultat) : Réserve légale : ${formatXof(previewAgo.reserveLegale)} • Dividendes distribués : ${formatXof(previewAgo.dividendes)} • Report à nouveau : ${formatXof(previewAgo.reportANouveau)}.`,
                            ],
                          },
                        ],
                      })
                    }
                  >
                    <Download className="h-4 w-4" />
                    Exporter PDF
                  </Button>
                </div>
                <h3 className="text-center text-base font-bold uppercase">
                  Procès-Verbal d&apos;Assemblée Générale Ordinaire — Exercice {previewAgo.exerciceAnnee}
                </h3>
                <p>
                  Société : <strong>{getCompanyName(previewAgo.companyTenantId)}</strong>
                </p>
                <p>
                  <strong>Résolution 1 (Approbation des comptes) :</strong> L&apos;Assemblée approuve les
                  états financiers SYSCOHADA de l&apos;exercice clos le{" "}
                  {new Date(previewAgo.dateCloture).toLocaleDateString("fr-FR")} faisant apparaître un
                  résultat net de <strong>{formatXof(previewAgo.resultatNet)}</strong>.
                </p>
                <p>
                  <strong>Résolution 2 (Affectation du résultat) :</strong> Réserve légale :{" "}
                  {formatXof(previewAgo.reserveLegale)} • Dividendes distribués :{" "}
                  {formatXof(previewAgo.dividendes)} • Report à nouveau :{" "}
                  {formatXof(previewAgo.reportANouveau)}.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ==================== ONGLET 5 : MODÈLES OECCA ==================== */}
        {activeTab === "modeles" && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end print:hidden">
              <div>
                <label className="block font-medium mb-1">Type de document OECCA</label>
                <Select2 value={docType} onValueChange={(v) => setDocType(v as any)}>
                  <option value="LETTRE_MISSION">Lettre de Mission (Tenue / Révision)</option>
                  <option value="ATTESTATION_COMPTES">Attestation de Présentation SYSCOHADA</option>
                  <option value="ATTESTATION_FISCALE">Attestation de Régularité Fiscale</option>
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Dossier Client</label>
                <Select2 value={docCompanyId} onValueChange={setDocCompanyId}>
                  <option value="">Sélectionner...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Exercice / Honoraires</label>
                <input
                  type="text"
                  value={docType === "LETTRE_MISSION" ? docHonoraire : docExercice}
                  onChange={(e) =>
                    docType === "LETTRE_MISSION"
                      ? setDocHonoraire(e.target.value)
                      : setDocExercice(e.target.value)
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() =>
                  void exportStructuredPdf({
                    fileName: `${docType}_${docExercice}.pdf`,
                    title:
                      docType === "LETTRE_MISSION"
                        ? "Lettre de Mission d'Expertise Comptable (Normes OECCA)"
                        : docType === "ATTESTATION_COMPTES"
                          ? `Attestation de Présentation des Comptes Annuels SYSCOHADA — Exercice ${docExercice}`
                          : `Attestation de Conformité & Régularité Fiscale — Exercice ${docExercice}`,
                    subtitle: selectedDocCompany?.name || "Client du Cabinet",
                    badge: "MODÈLE OECCA",
                    meta: [
                      { label: "Client", value: selectedDocCompany?.name || "Non sélectionné" },
                      {
                        label: docType === "LETTRE_MISSION" ? "Honoraires convenus" : "Exercice",
                        value: docType === "LETTRE_MISSION" ? docHonoraire : docExercice,
                      },
                    ],
                    sections: [
                      {
                        type: "text",
                        heading: "Objet & Engagements",
                        paragraphs:
                          docType === "LETTRE_MISSION"
                            ? [
                                `Le présent contrat définit les termes de la mission d'expertise comptable confiée par ${selectedDocCompany?.name || "le Client"} au Cabinet conformément aux normes professionnelles OECCA et à l'Acte Uniforme OHADA.`,
                                `Honoraires convenus : ${docHonoraire}.`,
                              ]
                            : [
                                `Nous attestons que les travaux comptables et fiscaux de ${selectedDocCompany?.name || "l'entité"} au titre de l'exercice ${docExercice} ont été exécutés conformément aux diligences professionnelles OECCA et au référentiel SYSCOHADA révisé.`,
                              ],
                      },
                    ],
                  })
                }
              >
                <Download className="h-4 w-4" />
                Exporter PDF
              </Button>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-sm text-gray-900 space-y-4">
              <h3 className="text-center text-lg font-bold uppercase">
                {docType === "LETTRE_MISSION"
                  ? "Lettre de Mission d'Expertise Comptable (Normes OECCA)"
                  : docType === "ATTESTATION_COMPTES"
                    ? `Attestation de Présentation des Comptes Annuels SYSCOHADA — Exercice ${docExercice}`
                    : `Attestation de Conformité & Régularité Fiscale — Exercice ${docExercice}`}
              </h3>
              <p>
                Client : <strong>{selectedDocCompany?.name || "[Sélectionner une entreprise]"}</strong>
              </p>
              {docType === "LETTRE_MISSION" ? (
                <p className="leading-relaxed">
                  Conformément aux normes professionnelles de l&apos;Ordre des Experts-Comptables et
                  Comptables Agréés du Bénin (OECCA), la présente lettre définit les termes et conditions
                  de notre mission de tenue/révision comptable, établissement des déclarations fiscales et
                  présentation des états financiers SYSCOHADA. Honoraires convenus :{" "}
                  <strong>{docHonoraire}</strong>.
                </p>
              ) : docType === "ATTESTATION_COMPTES" ? (
                <p className="leading-relaxed">
                  En notre qualité d&apos;Expert-Comptable inscrit au tableau de l&apos;OECCA, nous avons
                  effectué une mission de présentation des comptes annuels de la société{" "}
                  <strong>{selectedDocCompany?.name || "—"}</strong> relatifs à l&apos;exercice{" "}
                  <strong>{docExercice}</strong>. Sur la base de nos diligences, nous n&apos;avons pas
                  relevé d&apos;éléments remettant en cause la cohérence et la vraisemblance des comptes
                  annuels établis conformément au référentiel SYSCOHADA Révisé.
                </p>
              ) : (
                <p className="leading-relaxed">
                  Nous attestons que les déclarations fiscales (TVA, IS, AIB, ITS/VPS) de la société{" "}
                  <strong>{selectedDocCompany?.name || "—"}</strong> au titre de l&apos;exercice{" "}
                  <strong>{docExercice}</strong> ont été établies et contrôlées conformément aux
                  dispositions du Code Général des Impôts du Bénin.
                </p>
              )}
              <div className="pt-8 flex justify-between text-xs text-gray-600">
                <span>Fait à Cotonou, le {new Date().toLocaleDateString("fr-FR")}</span>
                <span className="font-semibold">Cachet &amp; Signature de l&apos;Expert-Comptable</span>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ONGLET 6 : REPRISE BALANCE N-1 ==================== */}
        {activeTab === "reprise" && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block font-medium mb-1">
                  Dossier Client cible <span className="text-rose-500">*</span>
                </label>
                <Select2 value={repriseCompanyId} onValueChange={setRepriseCompanyId}>
                  <option value="">Sélectionner...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Fichier Balance CSV (Numero;Libelle;Debit;Credit)</label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={(e) => handleParseBalanceCsv(e.target.files?.[0])}
                  className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand-700"
                />
              </div>
              <Button
                size="sm"
                variant="primary"
                disabled={!repriseCompanyId || repriseLines.length < 2 || repriseSubmitting}
                onClick={handleImportBalance}
              >
                {repriseSubmitting ? "Import en cours..." : `Importer (${repriseLines.length} lignes)`}
              </Button>
            </div>
            {repriseLines.length > 0 && (
              <p className="text-xs text-gray-600 dark:text-gray-300">
                Total Débit :{" "}
                <strong>{formatXof(repriseLines.reduce((s, l) => s + l.debit, 0))}</strong> • Total
                Crédit : <strong>{formatXof(repriseLines.reduce((s, l) => s + l.credit, 0))}</strong>
              </p>
            )}
          </div>
        )}
      </div>
    </RequireCabinetAccess>
  );
}
