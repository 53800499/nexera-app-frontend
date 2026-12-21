export interface PlatformKpis {
  tenants: {
    total: number;
    active: number;
    suspended: number;
    newThisMonth: number;
    growthRatePct: number;
  };
  users: {
    total: number;
    active: number;
    blocked: number;
    newThisMonth: number;
  };
  operations: {
    activeAssistanceSessions: number;
    openIncidents: number;
  };
  recentTenants: Array<{
    id: string;
    name: string;
    type: string;
    status: string;
    usersCount: number;
    createdAt: string;
  }>;
}

export interface PlatformTenant {
  id: string;
  name: string;
  type: string;
  status: 'ACTIVE' | 'SUSPENDED';
  statusReason?: string | null;
  suspendedAt?: string | null;
  suspendedBy?: string | null;
  cabinetInviteCode?: string | null;
  maxUsers?: number | null;
  storageLimitGb?: number | null;
  activeModules?: string[];
  usersCount: number;
  createdAt: string;
}

export interface PlatformTenantDetail extends PlatformTenant {
  users: Array<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
    isSuperAdmin: boolean;
    roles: string[];
    createdAt: string;
  }>;
  cabinetLinks?: Array<{
    id: string;
    permissions?: string[];
    createdAt?: string;
    companyTenant: { id: string; name: string; status?: string; type?: string };
  }>;
  companyLinks?: Array<{
    id: string;
    permissions?: string[];
    createdAt?: string;
    cabinetTenant: {
      id: string;
      name: string;
      status?: string;
      type?: string;
      cabinetInviteCode?: string | null;
    };
  }>;
  auditLogs?: PlatformAuditLogItem[];
}

export interface PlatformUserItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  isActive: boolean;
  isSuperAdmin: boolean;
  twoFactorEnabled?: boolean;
  lastLoginAt?: string | null;
  lastLoginIp?: string | null;
  createdAt: string;
  tenantId: string;
  tenantName: string;
  tenantStatus: string;
  roles: string[];
}

export interface PlatformAssistanceSessionItem {
  id: string;
  adminUserId: string;
  adminEmail: string;
  tenantId: string;
  tenantName?: string;
  ticketRef: string;
  justification: string;
  durationMinutes: number;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  remainingMinutes: number;
  startedAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  revokedBy?: string | null;
  sessionToken?: string;
}

export interface PlatformAuditLogItem {
  id: string;
  adminUserId?: string;
  adminEmail?: string;
  action: string;
  targetEntity: string;
  targetId?: string;
  targetLabel?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface PlatformHealthStatus {
  status: 'ONLINE' | 'DEGRADED';
  checkedAt: string;
  database: {
    status: string;
    latencyMs: number;
    engine: string;
    error: string | null;
    records: {
      tenants: number;
      users: number;
    };
  };
  process: {
    nodeVersion: string;
    platform: string;
    uptimeSeconds: number;
    uptimeFormatted: string;
    memory: {
      rssMb: number;
      heapUsedMb: number;
      heapTotalMb: number;
    };
  };
  services: {
    mailService: string;
    security: string;
  };
}

export interface PlatformIncidentItem {
  id: string;
  title: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED';
  impactedService: string;
  description: string;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTenantByAdminPayload {
  name: string;
  type?: 'company' | 'cabinet';
  maxUsers?: number;
  storageLimitGb?: number;
  activeModules?: string[];
  adminEmail: string;
  adminFirstName: string;
  adminLastName: string;
  adminPassword?: string;
}

export interface UpdateTenantQuotasPayload {
  maxUsers?: number;
  storageLimitGb?: number;
  activeModules?: string[];
}

export interface PlatformCronItem {
  id: string;
  name: string;
  schedule: string;
  module?: string;
  description: string;
  lastRunAt: string | null;
  lastStatus: 'SUCCESS' | 'FAILED' | 'NEVER_RUN' | 'PENDING' | 'IDLE' | 'ACTIVE';
  nextRunAt: string | null;
  lastDurationMs?: number | null;
  lastSummary?: string | null;
  triggeredBy?: string | null;
}

export interface PlatformExternalServiceItem {
  id?: string;
  name?: string;
  service?: string;
  status: 'OPERATIONAL' | 'DEGRADED' | 'OUTAGE' | string;
  latencyMs: number;
  details: string;
  checkedAt: string;
}

export interface PlatformBackupStatus {
  lastBackupAt: string | null;
  retentionDays: number;
  status?: 'SUCCESS' | 'RUNNING' | 'FAILED' | string;
  provider?: string;
  sizeEstimateMb?: number;
  backupsCount?: number;
  history: Array<{
    id: string;
    createdAt?: string;
    timestamp?: string;
    status: string;
    sizeMb: number;
    type?: string;
    triggeredBy?: string;
  }>;
}

export interface PlatformBroadcastItem {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ALERT';
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  createdBy?: string | null;
}

export interface PlatformMaintenanceStatus {
  enabled: boolean;
  message: string;
  estimatedEnd?: string | null;
  updatedBy?: string | null;
  updatedAt: string;
}


