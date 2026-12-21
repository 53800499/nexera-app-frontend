"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Plus, RefreshCw, Search, ShoppingCart, Trash2 } from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { achatsApi } from "../services/achatsApi.service";
import type { SupplierCategory, SupplierItem } from "../types/achats.types";

const formatXof = (val?: number | null) =>
  `${Math.round(Number(val || 0)).toLocaleString("fr-FR")} FCFA`;

export function FournisseursView() {
  const { confirm, showResult } = useActionFeedback();
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [ifu, setIfu] = useState("");
  const [rccm, setRccm] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState<SupplierCategory>("MARCHANDISES");
  const [compteComptable, setCompteComptable] = useState("401100");
  const [paymentTermDays, setPaymentTermDays] = useState(30);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await achatsApi.listSuppliers({ search: search.trim() || undefined });
      setSuppliers(data);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les fournisseurs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSuppliers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setSaving(true);
      const created = await achatsApi.createSupplier({
        name: name.trim(),
        ifu: ifu.trim() || undefined,
        rccm: rccm.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        category,
        compteComptable: compteComptable.trim() || "401100",
        paymentTermDays: Number(paymentTermDays),
      });
      setShowModal(false);
      setName("");
      setIfu("");
      setRccm("");
      setEmail("");
      setPhone("");
      setAddress("");
      await loadSuppliers();
      await showResult({
        variant: "success",
        title: "Fournisseur créé",
        message: `La fiche « ${created.name} » (${created.code}) a été ajoutée.`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Création impossible",
        message: err?.message || "Impossible de créer ce fournisseur.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (s: SupplierItem) => {
    const ok = await confirm({
      title: `Désactiver « ${s.name} » ?`,
      message: "Le fournisseur ne sera plus proposé lors des nouvelles factures d'achat (son historique reste conservé).",
      confirmLabel: "Désactiver",
      variant: "danger",
    });
    if (!ok) return;

    try {
      const res = await achatsApi.deactivateSupplier(s.id);
      await loadSuppliers();
      await showResult({ variant: "success", title: "Fournisseur désactivé", message: res.message });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Action impossible",
        message: err?.message || "Impossible de désactiver ce fournisseur.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Répertoire des Fournisseurs" />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                Fournisseurs &amp; Tiers Créditeurs (Compte 401)
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Renseignez l&apos;IFU (13 chiffres) pour appliquer le taux d&apos;AIB réduit (1% biens / 3% services) au lieu de 5%.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/achats">
              <Button size="sm" variant="outline" startIcon={<ShoppingCart className="w-3.5 h-3.5" />}>
                Factures d&apos;Achat
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={loadSuppliers}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
            >
              Actualiser
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setShowModal(true)}
              startIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Nouveau Fournisseur
            </Button>
          </div>
        </div>
      </div>

      {error && <ErrorState title="Erreur Fournisseurs" message={error} onRetry={loadSuppliers} />}

      <ComponentCard title="Liste des Fournisseurs" desc="Suivi de l'immatriculation IFU, du compte 401 et des soldes dus">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadSuppliers();
          }}
          className="mb-4 flex items-center gap-2 w-full sm:w-96"
        >
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, code, IFU ou email..."
              className="w-full h-10 rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>
          <Button size="sm" variant="outline" type="submit">
            Rechercher
          </Button>
        </form>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-500">
              <TableRow>
                <TableCell isHeader className="py-3 px-3">Code / Fournisseur</TableCell>
                <TableCell isHeader className="py-3 px-3">IFU / Régime AIB</TableCell>
                <TableCell isHeader className="py-3 px-3">Catégorie / Compte</TableCell>
                <TableCell isHeader className="py-3 px-3">Contact</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Solde Dû (401)</TableCell>
                <TableCell isHeader className="py-3 px-3">Statut</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center">
                    <LoadingBlock bare size="md" label="Chargement des fournisseurs..." />
                  </TableCell>
                </TableRow>
              ) : suppliers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-gray-500">
                    Aucun fournisseur enregistré pour le moment.
                  </TableCell>
                </TableRow>
              ) : (
                suppliers.map((s) => (
                  <TableRow key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                    <TableCell className="py-3 px-3">
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {s.name}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">{s.code}</span>
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      {s.ifu ? (
                        <div>
                          <span className="font-mono text-gray-800 dark:text-gray-200 block">
                            {s.ifu}
                          </span>
                          <Badge color="success" variant="light" size="sm">
                            AIB {s.category === "SERVICES" ? "3%" : "1%"}
                          </Badge>
                        </div>
                      ) : (
                        <Badge color="warning" variant="light" size="sm">
                          Sans IFU (AIB 5%)
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <span className="block text-gray-700 dark:text-gray-300">{s.category}</span>
                      <span className="text-[11px] font-mono text-gray-400">
                        Cpt {s.compteComptable} • {s.paymentTermDays} j
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-500">
                      <span className="block">{s.email || "—"}</span>
                      <span className="text-[11px]">{s.phone || ""}</span>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {formatXof(s.soldeDu)}
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <Badge color={s.isActive ? "success" : "light"} variant="light" size="sm">
                        {s.isActive ? "Actif" : "Inactif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right">
                      {s.isActive && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Désactiver
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </ComponentCard>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)}>
        <form onSubmit={handleCreate} className="p-5 sm:p-6 space-y-4 text-xs">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Nouveau Fournisseur (Compte 401)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Raison sociale / Nom *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: SOBEBRA SA, Cabinet Conseil..."
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">IFU (13 chiffres)</label>
              <input
                type="text"
                maxLength={13}
                value={ifu}
                onChange={(e) => setIfu(e.target.value)}
                placeholder="Ex: 3201800123456"
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Catégorie</label>
              <Select2 value={category} onValueChange={(v) => setCategory(v as SupplierCategory)}>
                <option value="MARCHANDISES">Marchandises</option>
                <option value="SERVICES">Prestations de services</option>
                <option value="TRAVAUX">Travaux</option>
                <option value="IMMOBILISATIONS">Immobilisations</option>
                <option value="AUTRE">Autre</option>
              </Select2>
            </div>

            <div>
              <label className="block font-medium mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Téléphone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Compte comptable (SYSCOHADA)</label>
              <input
                type="text"
                value={compteComptable}
                onChange={(e) => setCompteComptable(e.target.value)}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Délai de règlement (jours)</label>
              <input
                type="number"
                min="0"
                value={paymentTermDays}
                onChange={(e) => setPaymentTermDays(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={saving}>
              {saving ? "Création..." : "Créer le fournisseur"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
