"use client";

import { useMemo } from "react";
import {
  canManageCatalogue,
  canManageClients,
  canManageInvoices,
  canManageOrders,
  canManagePayments,
  canManageQuotations,
  canManageReminders,
  canManageSettings,
  canReadCatalogue,
  canReadClients,
  canReadDashboard,
  canReadInvoices,
  canReadOrders,
  canReadPayments,
  canReadQuotations,
  canReadReminders,
  canReadSettings,
  canReadStock,
  canManageStock,
  canReadRh,
  canManageRh,
  canRequestLeaves,
  canReadNotesFrais,
  canSubmitExpenses,
  canReadFiscalite,
  canManageFiscalite,
  canReadComptabilite,
  canManageComptabilite,
  hasAnyPermissionCode,
  hasPermissionCode,
  PERMISSION_CODES,
} from "@/modules/auth/utils/permissionCodes";
import { useAuthUser } from "@/modules/auth/hooks/useAuthUser";
import type { NavPermissions } from "./types";

export function useNavPermissions(): NavPermissions {
  const user = useAuthUser();

  return useMemo(() => {
    const isCabinetActingMode =
      (typeof window !== "undefined" &&
        Boolean(sessionStorage.getItem("nexera_cabinet_return_session"))) ||
      Boolean(user?.roles?.some((r) => String(r).toUpperCase().startsWith("CABINET_")));

    const canManageComptaWrite = hasAnyPermissionCode(user, [
      "manage:compta",
      "compta.write",
      "compta.ecritures.write",
    ]);
    const canValidateCompta = hasAnyPermissionCode(user, [
      "manage:compta",
      "compta.ecritures.validate",
    ]);
    const canCloseCompta = hasAnyPermissionCode(user, [
      "manage:compta",
      "compta.cloture.execute",
    ]);
    const canValidateNotesFrais = hasAnyPermissionCode(user, [
      "manage:ndf",
      "ndf.reports.validate",
      "ndf.refund.manage",
    ]);

    return {
      dashboard: canReadDashboard(user),
      clients: canReadClients(user),
      catalogue: canReadCatalogue(user),
      stock: canReadStock(user),
      quotations: canReadQuotations(user),
      orders: canReadOrders(user),
      invoices: canReadInvoices(user),
      payments: canReadPayments(user),
      reminders: canReadReminders(user),
      // /rapports est protégé par RequireDashboardAccess (dashboard.read) : ne jamais l'afficher sans cette permission
      reports: canReadDashboard(user),
      settings: isCabinetActingMode
        ? canManageSettings(user)
        : canReadSettings(user),
      users: hasPermissionCode(user, PERMISSION_CODES.MANAGE_USERS),
      roles: hasAnyPermissionCode(user, [
        PERMISSION_CODES.MANAGE_ROLES,
        PERMISSION_CODES.MANAGE_PERMISSIONS,
        PERMISSION_CODES.ROLES_READ,
      ]),
      rh: canReadRh(user) || canRequestLeaves(user),
      rhAdmin: canReadRh(user),
      canManageRh: canManageRh(user),
      notesFrais: canReadNotesFrais(user),
      canManageNotesFrais: canSubmitExpenses(user),
      fiscalite: canReadFiscalite(user),
      canManageFiscalite: canManageFiscalite(user),
      comptabilite: canReadComptabilite(user),
      canManageComptabilite: canManageComptabilite(user),
      canManageClients: canManageClients(user),
      canManageCatalogue: canManageCatalogue(user),
      canManageStock: canManageStock(user),
      canManageQuotations: canManageQuotations(user),
      canManageOrders: canManageOrders(user),
      canManageInvoices: canManageInvoices(user),
      canManagePayments: canManagePayments(user),
      canManageReminders: canManageReminders(user),
      canManageUsers: hasPermissionCode(user, PERMISSION_CODES.MANAGE_USERS),
      canManageRoles: hasPermissionCode(user, PERMISSION_CODES.MANAGE_ROLES),
      canManageSettings: canManageSettings(user),
      isCabinetActingMode,
      canManageComptaWrite,
      canValidateCompta,
      canCloseCompta,
      canValidateNotesFrais,
    };
  }, [user]);
}
