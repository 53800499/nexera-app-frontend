import { authorizedFetch } from '@/shared/http/authorizedFetch';
import type {
  CreateTenantByAdminPayload,
  PlatformAssistanceSessionItem,
  PlatformAuditLogItem,
  PlatformBackupStatus,
  PlatformBroadcastItem,
  PlatformCronItem,
  PlatformExternalServiceItem,
  PlatformHealthStatus,
  PlatformIncidentItem,
  PlatformKpis,
  PlatformMaintenanceStatus,
  PlatformTenant,
  PlatformTenantDetail,
  PlatformUserItem,
  UpdateTenantQuotasPayload,
} from '../types/platform.types';

export const platformApi = {
  // 1. Dashboard
  getKpis: () => authorizedFetch<PlatformKpis>('/platform/dashboard/kpis'),
  getRecentActivity: (limit = 10) =>
    authorizedFetch<PlatformAuditLogItem[]>(`/platform/dashboard/activity?limit=${limit}`),

  // 2. Tenants
  getTenants: (params?: {
    search?: string;
    status?: string;
    type?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.status) q.append('status', params.status);
    if (params?.type) q.append('type', params.type);
    if (params?.page) q.append('page', String(params.page));
    if (params?.limit) q.append('limit', String(params.limit));
    const qs = q.toString() ? `?${q.toString()}` : '';
    return authorizedFetch<{
      items: PlatformTenant[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/platform/tenants${qs}`);
  },

  getTenantDetail: (id: string) =>
    authorizedFetch<PlatformTenantDetail>(`/platform/tenants/${id}`),

  suspendTenant: (id: string, reason: string) =>
    authorizedFetch<{ success: boolean; message: string; tenant: PlatformTenant }>(
      `/platform/tenants/${id}/suspend`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      },
    ),

  activateTenant: (id: string, reason?: string) =>
    authorizedFetch<{ success: boolean; message: string; tenant: PlatformTenant }>(
      `/platform/tenants/${id}/activate`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      },
    ),

  createTenant: (data: CreateTenantByAdminPayload) =>
    authorizedFetch<{ success: boolean; tenant: PlatformTenant; initialUser: any }>(
      '/platform/tenants',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    ),

  updateTenantQuotas: (id: string, quotas: UpdateTenantQuotasPayload) =>
    authorizedFetch<{ success: boolean; tenant: PlatformTenant }>(
      `/platform/tenants/${id}/quotas`,
      {
        method: 'PATCH',
        body: JSON.stringify(quotas),
      },
    ),

  exportTenants: async () => {
    // Fetches CSV text directly
    return authorizedFetch<string>('/platform/tenants/export');
  },

  // 3. Global Users
  getUsers: (params?: {
    search?: string;
    isActive?: string;
    tenantId?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.isActive) q.append('isActive', params.isActive);
    if (params?.tenantId) q.append('tenantId', params.tenantId);
    if (params?.page) q.append('page', String(params.page));
    if (params?.limit) q.append('limit', String(params.limit));
    const qs = q.toString() ? `?${q.toString()}` : '';
    return authorizedFetch<{
      items: PlatformUserItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/platform/users${qs}`);
  },

  toggleUserStatus: (id: string, isActive: boolean, reason?: string) =>
    authorizedFetch<{ success: boolean; message: string; user: any }>(
      `/platform/users/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isActive, reason }),
      },
    ),

  resetUserPassword: (
    id: string,
    data?: { method?: 'EMAIL' | 'LINK' | 'MANUAL'; newPassword?: string },
  ) =>
    authorizedFetch<{
      success: boolean;
      message: string;
      method?: string;
      mailSent?: boolean;
      resetUrl?: string;
    }>(`/platform/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify(data || { method: 'EMAIL' }),
    }),

  toggleSuperAdmin: (id: string, isSuperAdmin: boolean, reason?: string) =>
    authorizedFetch<{ success: boolean; message: string; user: any }>(
      `/platform/users/${id}/super-admin`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isSuperAdmin, reason }),
      },
    ),

  revokeUserSessions: (id: string, reason?: string) =>
    authorizedFetch<{ success: boolean; message: string }>(
      `/platform/users/${id}/revoke-sessions`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    ),

  resetUser2FA: (id: string, reason?: string) =>
    authorizedFetch<{ success: boolean; message: string }>(
      `/platform/users/${id}/reset-2fa`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    ),

  getUserActivity: (id: string) =>
    authorizedFetch<{
      user: {
        id: string;
        fullName?: string;
        firstName?: string;
        lastName?: string;
        email: string;
        lastLoginAt: string | null;
        lastLoginIp: string | null;
      };
      logs?: PlatformAuditLogItem[];
      auditLogs?: PlatformAuditLogItem[];
    }>(`/platform/users/${id}/activity`),

  // 4. Controlled Assistance
  getAssistanceSessions: () =>
    authorizedFetch<PlatformAssistanceSessionItem[]>('/platform/assistance'),

  initiateAssistance: (data: {
    tenantId: string;
    ticketRef: string;
    justification: string;
    durationMinutes?: number;
  }) =>
    authorizedFetch<{ success: boolean; message: string; session: any }>(
      '/platform/assistance/initiate',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    ),

  revokeAssistance: (id: string, reason?: string) =>
    authorizedFetch<{ success: boolean; message: string; session: any }>(
      `/platform/assistance/${id}/revoke`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    ),

  // 5. Audit Logs
  getAuditLogs: (params?: {
    action?: string;
    targetEntity?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.action) q.append('action', params.action);
    if (params?.targetEntity) q.append('targetEntity', params.targetEntity);
    if (params?.search) q.append('search', params.search);
    if (params?.page) q.append('page', String(params.page));
    if (params?.limit) q.append('limit', String(params.limit));
    const qs = q.toString() ? `?${q.toString()}` : '';
    return authorizedFetch<{
      items: PlatformAuditLogItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/platform/audit${qs}`);
  },

  // 6. Health
  getHealth: () => authorizedFetch<PlatformHealthStatus>('/platform/health'),

  // 7. Incidents
  getIncidents: () => authorizedFetch<PlatformIncidentItem[]>('/platform/incidents'),

  createIncident: (data: {
    title: string;
    severity?: string;
    impactedService: string;
    description: string;
  }) =>
    authorizedFetch<PlatformIncidentItem>('/platform/incidents', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateIncident: (
    id: string,
    data: {
      title?: string;
      severity?: string;
      status?: string;
      description?: string;
    },
  ) =>
    authorizedFetch<PlatformIncidentItem>(`/platform/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // 8. Technical Supervision (Crons, Services, Backups)
  getCrons: () => authorizedFetch<PlatformCronItem[]>('/platform/crons'),

  runCron: (id: string) =>
    authorizedFetch<{
      success: boolean;
      cronId: string;
      name: string;
      status: 'SUCCESS' | 'FAILED';
      durationMs: number;
      summary: string;
      executedAt: string;
    }>(`/platform/crons/${id}/run`, { method: 'POST' }),

  getExternalServices: () =>
    authorizedFetch<PlatformExternalServiceItem[]>('/platform/external-services'),

  getBackups: () => authorizedFetch<PlatformBackupStatus>('/platform/backups'),

  triggerBackup: () =>
    authorizedFetch<{ success: boolean; message: string; backup: any }>(
      '/platform/backups/trigger',
      { method: 'POST' },
    ),

  // 9. Global Broadcasts & Maintenance
  getActiveBroadcast: () =>
    authorizedFetch<PlatformBroadcastItem | null>('/platform/broadcasts/active'),

  listBroadcasts: () =>
    authorizedFetch<PlatformBroadcastItem[]>('/platform/broadcasts'),

  createBroadcast: (data: {
    title: string;
    message: string;
    type?: string;
    isActive?: boolean;
    startsAt?: string;
    endsAt?: string;
  }) =>
    authorizedFetch<PlatformBroadcastItem>('/platform/broadcasts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  toggleBroadcast: (id: string, isActive: boolean) =>
    authorizedFetch<{ success: boolean; broadcast: PlatformBroadcastItem }>(
      `/platform/broadcasts/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      },
    ),

  deleteBroadcast: (id: string) =>
    authorizedFetch<{ success: boolean }>(`/platform/broadcasts/${id}`, {
      method: 'DELETE',
    }),

  getMaintenanceStatus: () =>
    authorizedFetch<PlatformMaintenanceStatus>('/platform/maintenance'),

  updateMaintenanceStatus: (data: {
    enabled: boolean;
    message?: string;
    estimatedEnd?: string;
  }) =>
    authorizedFetch<{ success: boolean; maintenance: PlatformMaintenanceStatus }>(
      '/platform/maintenance',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    ),
};

