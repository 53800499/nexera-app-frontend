"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  Plus,
  Smartphone,
  Upload,
  Wallet,
} from "lucide-react";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";

interface CashMovement {
  id: string;
  sens: "ENTREE" | "SORTIE";
  montant: number;
  libelle: string;
  reference: string | null;
  mode: string;
  createdAt: string;
}

interface CashSession {
  id: string;
  codeCaisse: string;
  libelle: string;
  typeCompte: "CAISSE" | "MOBILE_MONEY";
  operateur: string | null;
  dateSession: string;
  soldeOuverture: number;
  totalEntrees: number;
  totalSorties: number;
  soldeTheorique: number;
  soldeReelCompte: number | null;
  ecart: number | null;
  statut: "OUVERTE" | "CLOTUREE";
  notes: string | null;
  movements: CashMovement[];
}

interface ParsedBankLine {
  date: string;
  libelle: string;
  debit: number;
  credit: number;
}

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const formatXof = (val?: number | null) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export function JournalCaisseMobileMoneyTab() {
  const { showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery<CashSession[]>({
    queryKey: TENANT_QUERY_KEYS.tresorerieCaisses(tenantId),
    queryFn: () => authorizedFetch<CashSession[]>("/dashboard/tresorerie/caisses"),
    enabled: tenantId !== "anonymous",
  });

  const sessions = sessionsQuery.data ?? [];
  const loading = sessionsQuery.isLoading;
  const error = sessionsQuery.error
    ? (sessionsQuery.error as any)?.message || "Impossible de charger les sessions de caisse."
    : null;

  // Open session modal
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [codeCaisse, setCodeCaisse] = useState("CAISSE-01");
  const [libelle, setLibelle] = useState("Caisse Principale");
  const [typeCompte, setTypeCompte] = useState<"CAISSE" | "MOBILE_MONEY">("CAISSE");
  const [operateur, setOperateur] = useState("MTN MoMo");
  const [soldeOuverture, setSoldeOuverture] = useState(0);
  const [saving, setSaving] = useState(false);

  // Movement modal
  const [movementSession, setMovementSession] = useState<CashSession | null>(null);
  const [movSens, setMovSens] = useState<"ENTREE" | "SORTIE">("ENTREE");
  const [movMontant, setMovMontant] = useState(0);
  const [movLibelle, setMovLibelle] = useState("");
  const [movRef, setMovRef] = useState("");

  // Close modal
  const [closeSession, setCloseSession] = useState<CashSession | null>(null);
  const [soldeReel, setSoldeReel] = useState(0);
  const [closeNotes, setCloseNotes] = useState("");

  const load = async () => {
    await queryClient.invalidateQueries({
      queryKey: TENANT_QUERY_KEYS.tresorerieAll(tenantId),
    });
  };

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authorizedFetch("/dashboard/tresorerie/caisses/ouvrir", {
        method: "POST",
        body: JSON.stringify({
          codeCaisse,
          libelle,
          typeCompte,
          operateur: typeCompte === "MOBILE_MONEY" ? operateur : undefined,
          soldeOuverture: Number(soldeOuverture) || 0,
        }),
      });
      setShowOpenModal(false);
      await load();
      await showResult({
        variant: "success",
        title: "Session ouverte",
        message: `La session ${codeCaisse} (${libelle}) est ouverte.`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Ouverture impossible",
        message: err?.message || "Erreur lors de l'ouverture de la caisse.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementSession || !movLibelle.trim() || movMontant <= 0) return;
    setSaving(true);
    try {
      await authorizedFetch(`/dashboard/tresorerie/caisses/${movementSession.id}/mouvements`, {
        method: "POST",
        body: JSON.stringify({
          sens: movSens,
          montant: Number(movMontant),
          libelle: movLibelle.trim(),
          reference: movRef.trim() || undefined,
        }),
      });
      setMovementSession(null);
      setMovMontant(0);
      setMovLibelle("");
      setMovRef("");
      await load();
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Mouvement impossible",
        message: err?.message || "Erreur lors de l'enregistrement du mouvement.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCloseSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closeSession) return;
    setSaving(true);
    try {
      await authorizedFetch(`/dashboard/tresorerie/caisses/${closeSession.id}/cloturer`, {
        method: "POST",
        body: JSON.stringify({
          soldeReelCompte: Number(soldeReel) || 0,
          notes: closeNotes.trim() || undefined,
        }),
      });
      setCloseSession(null);
      setCloseNotes("");
      await load();
      await showResult({
        variant: "success",
        title: "Caisse clôturée",
        message: "La clôture journalière et le contrôle d'écart ont été enregistrés.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Clôture impossible",
        message: err?.message || "Erreur lors de la clôture.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingBlock label="Chargement du journal de caisse & Mobile Money..." />;
  if (error) return <ErrorState title="Journal de Caisse" message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Journal de Caisse Quotidien & Portefeuilles Mobile Money
          </h2>
          <p className="text-xs text-gray-500">
            Ouvrez une journée de caisse (espèces) ou un portefeuille Mobile Money (MTN MoMo, Moov Money, Celtiis), saisissez vos mouvements et contrôlez l&apos;écart en clôture.
          </p>
        </div>
        <Button size="sm" variant="primary" onClick={() => setShowOpenModal(true)}>
          <Plus className="h-4 w-4" />
          Ouvrir Caisse / Mobile Money
        </Button>
      </div>

      {sessions.length === 0 ? (
        <ComponentCard title="Aucune session active">
          <p className="py-6 text-center text-sm text-gray-500">
            Cliquez sur « Ouvrir Caisse / Mobile Money » pour démarrer votre premier journal de caisse quotidien.
          </p>
        </ComponentCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {s.typeCompte === "MOBILE_MONEY" ? (
                    <Smartphone className="h-5 w-5 text-amber-500" />
                  ) : (
                    <Wallet className="h-5 w-5 text-brand-500" />
                  )}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      {s.codeCaisse} — {s.libelle}
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      {s.typeCompte === "MOBILE_MONEY"
                        ? `Mobile Money (${s.operateur || "Opérateur"})`
                        : "Caisse Espèces"}{" "}
                      • {new Date(s.dateSession).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    s.statut === "OUVERTE"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                  }`}
                >
                  {s.statut === "OUVERTE" ? "Ouverte" : "Clôturée"}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg bg-gray-50 p-3 text-xs dark:bg-gray-800/40">
                <div>
                  <p className="text-[10px] text-gray-500">Ouverture</p>
                  <p className="font-mono font-semibold">{formatXof(s.soldeOuverture)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500">Entrées</p>
                  <p className="font-mono font-semibold text-emerald-600">
                    +{formatXof(s.totalEntrees)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500">Sorties</p>
                  <p className="font-mono font-semibold text-rose-600">
                    -{formatXof(s.totalSorties)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500">Solde Théorique</p>
                  <p className="font-mono font-bold text-gray-900 dark:text-white">
                    {formatXof(s.soldeTheorique)}
                  </p>
                </div>
              </div>

              {s.statut === "CLOTUREE" && (
                <div className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-800">
                  <span>Solde réel compté : {formatXof(s.soldeReelCompte)}</span>
                  <span
                    className={`font-mono font-bold ${
                      (s.ecart || 0) === 0
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    Écart : {(s.ecart || 0) > 0 ? "+" : ""}
                    {formatXof(s.ecart)}
                  </span>
                </div>
              )}

              {s.movements.length > 0 && (
                <div className="max-h-40 overflow-y-auto divide-y divide-gray-100 text-xs dark:divide-gray-800">
                  {s.movements.map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-2">
                        {m.sens === "ENTREE" ? (
                          <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
                        )}
                        <span className="text-gray-700 dark:text-gray-300">{m.libelle}</span>
                      </div>
                      <span
                        className={`font-mono font-semibold ${
                          m.sens === "ENTREE" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {m.sens === "ENTREE" ? "+" : "-"}
                        {formatXof(m.montant)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {s.statut === "OUVERTE" && (
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setMovementSession(s);
                      setMovSens("ENTREE");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Mouvement
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setCloseSession(s);
                      setSoldeReel(s.soldeTheorique);
                    }}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Clôturer
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Ouverture */}
      <Modal isOpen={showOpenModal} onClose={() => setShowOpenModal(false)}>
        <form onSubmit={handleOpenSession} className="p-6 space-y-4 text-xs">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            Ouvrir un Journal de Caisse ou Portefeuille Mobile Money
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Type de compte</label>
              <Select2
                value={typeCompte}
                onValueChange={(v) => {
                  const next = v as "CAISSE" | "MOBILE_MONEY";
                  setTypeCompte(next);
                  if (next === "MOBILE_MONEY") {
                    setCodeCaisse("MOMO-01");
                    setLibelle("Portefeuille MTN MoMo");
                  } else {
                    setCodeCaisse("CAISSE-01");
                    setLibelle("Caisse Principale");
                  }
                }}
              >
                <option value="CAISSE">Caisse Espèces (57x)</option>
                <option value="MOBILE_MONEY">Mobile Money (MTN / Moov / Celtiis)</option>
              </Select2>
            </div>
            <div>
              <label className="block font-medium mb-1">Code <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={codeCaisse}
                onChange={(e) => setCodeCaisse(e.target.value.toUpperCase())}
                className={`${INPUT_CLASS} font-mono uppercase`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Libellé <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={libelle}
                onChange={(e) => setLibelle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            {typeCompte === "MOBILE_MONEY" && (
              <div>
                <label className="block font-medium mb-1">Opérateur</label>
                <Select2 value={operateur} onValueChange={setOperateur}>
                  <option value="MTN MoMo">MTN MoMo</option>
                  <option value="Moov Money">Moov Money</option>
                  <option value="Celtiis Cash">Celtiis Cash</option>
                </Select2>
              </div>
            )}
            <div>
              <label className="block font-medium mb-1">Solde d&apos;ouverture (FCFA)</label>
              <input
                type="number"
                min={0}
                value={soldeOuverture}
                onChange={(e) => setSoldeOuverture(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowOpenModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={saving}>
              {saving ? "Ouverture..." : "Ouvrir la session"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Mouvement */}
      {movementSession && (
        <Modal isOpen={!!movementSession} onClose={() => setMovementSession(null)}>
          <form onSubmit={handleAddMovement} className="p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Nouveau Mouvement — {movementSession.codeCaisse}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Sens</label>
                <Select2 value={movSens} onValueChange={(v) => setMovSens(v as "ENTREE" | "SORTIE")}>
                  <option value="ENTREE">Entrée (Encaissement)</option>
                  <option value="SORTIE">Sortie (Décaissement)</option>
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Montant (FCFA) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  min={1}
                  required
                  value={movMontant}
                  onChange={(e) => setMovMontant(Number(e.target.value))}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Libellé / Motif <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={movLibelle}
                  onChange={(e) => setMovLibelle(e.target.value)}
                  placeholder="Ex : Vente comptoir, Achat fournitures..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Référence / N° Reçu</label>
                <input
                  type="text"
                  value={movRef}
                  onChange={(e) => setMovRef(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={() => setMovementSession(null)}>
                Annuler
              </Button>
              <Button size="sm" variant="primary" type="submit" disabled={saving}>
                Enregistrer
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Clôture */}
      {closeSession && (
        <Modal isOpen={!!closeSession} onClose={() => setCloseSession(null)}>
          <form onSubmit={handleCloseSession} className="p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Clôturer {closeSession.codeCaisse} — Contrôle d&apos;écart
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Solde théorique calculé : <strong>{formatXof(closeSession.soldeTheorique)}</strong>
            </p>
            <div>
              <label className="block font-medium mb-1">Solde réel compté (FCFA) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min={0}
                required
                value={soldeReel}
                onChange={(e) => setSoldeReel(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Justification d&apos;écart (si applicable)</label>
              <textarea
                rows={2}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={() => setCloseSession(null)}>
                Annuler
              </Button>
              <Button size="sm" variant="primary" type="submit" disabled={saving}>
                Confirmer la clôture
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export function ImportReleveBancaireTab() {
  const [fileName, setFileName] = useState<string>("");
  const [lines, setLines] = useState<ParsedBankLine[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  const handleFileChange = (file?: File | null) => {
    if (!file) return;
    setFileName(file.name);
    setParseError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      const parsed: ParsedBankLine[] = [];

      if (file.name.toLowerCase().endsWith(".ofx")) {
        const blocks = content.split(/<STMTTRN>/i).slice(1);
        for (const b of blocks) {
          const dt = b.match(/<DTPOSTED>([0-9]{8})/i)?.[1] || "";
          const amt = Number(b.match(/<TRNAMT>([-0-9.,]+)/i)?.[1]?.replace(",", ".") || 0);
          const name = (b.match(/<NAME>([^\r\n<]+)/i)?.[1] || b.match(/<MEMO>([^\r\n<]+)/i)?.[1] || "Opération bancaire").trim();
          const formattedDate = dt ? `${dt.slice(6, 8)}/${dt.slice(4, 6)}/${dt.slice(0, 4)}` : "—";
          parsed.push({
            date: formattedDate,
            libelle: name,
            debit: amt < 0 ? Math.abs(amt) : 0,
            credit: amt > 0 ? amt : 0,
          });
        }
      } else {
        const rows = content.split(/\r?\n/).filter((r) => r.trim().length > 0);
        for (let i = 1; i < rows.length; i++) {
          const sep = rows[i].includes(";") ? ";" : ",";
          const cols = rows[i].split(sep).map((c) => c.replace(/^"|"$/g, "").trim());
          if (cols.length < 3) continue;
          const debit = Number(String(cols[2] || "0").replace(/\s/g, "").replace(",", ".")) || 0;
          const credit = Number(String(cols[3] || "0").replace(/\s/g, "").replace(",", ".")) || 0;
          parsed.push({
            date: cols[0] || "—",
            libelle: cols[1] || "Opération bancaire",
            debit: debit < 0 ? Math.abs(debit) : debit,
            credit: credit > 0 ? credit : debit < 0 ? 0 : 0,
          });
        }
      }
      setLines(parsed);
      if (parsed.length === 0) {
        setParseError(
          "Aucune ligne d'opération détectée. Vérifiez que votre fichier CSV suit le format Date;Libellé;Débit;Crédit (avec en-tête) ou est un fichier OFX valide.",
        );
      }
    };
    reader.readAsText(file);
  };

  const totalDebit = lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = lines.reduce((s, l) => s + l.credit, 0);
  const soldeNet = totalCredit - totalDebit;

  return (
    <ComponentCard
      title="Import & Pré-analyse de Relevés Bancaires (CSV / OFX)"
      desc="Importez votre relevé bancaire (BOA, Ecobank, NSIA, Orabank, SGB) au format CSV ou OFX pour contrôler vos flux puis lancer le rapprochement comptable."
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-800/30">
          <div className="flex items-center gap-3">
            <Upload className="h-5 w-5 text-brand-500" />
            <div className="text-xs">
              <p className="font-semibold text-gray-900 dark:text-white">
                {fileName || "Sélectionnez un fichier .CSV (Date;Libellé;Débit;Crédit) ou .OFX"}
              </p>
              <p className="text-gray-500">
                Lecture instantanée sans perte de formatage • Compatible rapprochement bancaire SYSCOHADA.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600">
              Choisir un relevé
              <input
                type="file"
                accept=".csv,.ofx,.txt"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
            <Link
              href="/comptabilite/rapprochement"
              className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              Ouvrir le Rapprochement →
            </Link>
          </div>
        </div>

        {parseError && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {parseError}
          </div>
        )}

        {lines.length > 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3 text-xs dark:border-gray-800 dark:bg-gray-800/40">
              <div>
                <p className="text-gray-500">Opérations lues</p>
                <p className="font-mono font-bold text-gray-900 dark:text-white">{lines.length}</p>
              </div>
              <div>
                <p className="text-gray-500">Total Crédits (Entrées)</p>
                <p className="font-mono font-bold text-emerald-600">+{formatXof(totalCredit)}</p>
              </div>
              <div>
                <p className="text-gray-500">Total Débits (Sorties)</p>
                <p className="font-mono font-bold text-rose-600">-{formatXof(totalDebit)}</p>
              </div>
              <div>
                <p className="text-gray-500">Variation Nette</p>
                <p className={`font-mono font-bold ${soldeNet >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {soldeNet > 0 ? "+" : ""}
                  {formatXof(soldeNet)}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Libellé bancaire</th>
                  <th className="px-3 py-2 text-right">Débit (Sortie)</th>
                  <th className="px-3 py-2 text-right">Crédit (Entrée)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {lines.slice(0, 50).map((l, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-mono">{l.date}</td>
                    <td className="px-3 py-2">{l.libelle}</td>
                    <td className="px-3 py-2 text-right font-mono text-rose-600">
                      {l.debit > 0 ? formatXof(l.debit) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-600">
                      {l.credit > 0 ? formatXof(l.credit) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        )}
      </div>
    </ComponentCard>
  );
}

