// Copia de frontend/src/lib/permissions.ts (espejo del catálogo del backend).
// Espejo del catálogo del backend (backend/src/access/access.catalog.ts).
// El backend es quien decide; aquí solo se usa para mostrar u ocultar la interfaz.

export type ModuleKey =
  | 'core'
  | 'rounds'
  | 'wallet'
  | 'rewards'
  | 'live'
  | 'reports'
  | 'points'
  | 'seasons'
  | 'bonuses'
  | 'challenges'
  | 'leagues'
  | 'branding'
  | 'roles'
  | 'audit'
  | 'moderation'
  | 'theme'
  | 'coadmin'
  | 'coordinator';

export type PermissionKey =
  | 'users:view'
  | 'users:manage'
  | 'roles:manage'
  | 'settings:manage'
  | 'branding:manage'
  | 'audit:view'
  | 'rounds:play'
  | 'rounds:manage'
  | 'rounds:revert'
  | 'wallet:redeem'
  | 'payments:view'
  | 'payments:register'
  | 'points:manage'
  | 'seasons:manage'
  | 'bonuses:manage'
  | 'challenges:manage'
  | 'rewards:redeem'
  | 'rewards:manage'
  | 'leagues:redeem'
  | 'leagues:manage'
  | 'live:broadcast'
  | 'live:guests'
  | 'live:speak'
  | 'live:camera'
  | 'reports:view'
  | 'theme:manage'
  | 'moderation:manage'
  | 'mod:payments'
  | 'mod:chat'
  | 'mod:users'
  | 'coadmin:manage'
  | 'coordinator:manage';

export type SubscriptionStatus =
  | 'TRIALING'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'EXPIRED'
  | 'NONE';

export interface SubscriptionView {
  status: SubscriptionStatus;
  plan: { key: string; name: string } | null;
  endsAt: string | null;
  modules: ModuleKey[];
  blockedBySubscription: ModuleKey[];
  /** Cuántos co-administradores activos permite el plan (o la consola) para esta sala. */
  coadminLimit?: number;
  /** Cuántos coordinadores activos permite el plan (o la consola). */
  coordinatorLimit?: number;
  /** Cobro mensual de la sala (null = la plataforma no controla el pago). */
  billing?: {
    state: 'UP_TO_DATE' | 'DUE_SOON' | 'GRACE' | 'OVERDUE' | 'NOT_CONFIGURED';
    period: string | null;
    dueDate: string | null;
    graceEndsOn: string | null;
    graceDaysLeft: number | null;
    daysUntilDue: number | null;
  } | null;
}

/** Respuesta de GET /api/access/me. */
export interface AccessMe {
  permissions: PermissionKey[];
  subscription: SubscriptionView;
}

/**
 * Permisos "de jugador": cualquier otro lleva al panel de gestión (igual que en el backend).
 * Los de moderador también: el moderador sigue en la vista de jugador.
 */
const PLAYER_PERMISSIONS = new Set<PermissionKey>([
  'rounds:play',
  'wallet:redeem',
  'rewards:redeem',
  'leagues:redeem',
  'mod:payments',
  'mod:chat',
  'mod:users',
  'live:speak',
  'live:camera',
]);

export const isStaff = (access: AccessMe) =>
  access.permissions.some(p => !PLAYER_PERMISSIONS.has(p));

export const can = (access: AccessMe | null, permission: PermissionKey) =>
  !!access?.permissions.includes(permission);

export const hasModule = (access: AccessMe | null, module: ModuleKey) =>
  !!access?.subscription.modules.includes(module);

/** Suscripción que ya no permite usar los módulos del plan. */
export const isLapsed = (s: SubscriptionView) =>
  s.status === 'EXPIRED' || s.status === 'NONE';

// ─────────────── Gestión de roles (/api/access) ───────────────

export interface CatalogModule {
  key: ModuleKey;
  name: string;
  description: string;
  /** false = el plan del organizador no lo incluye: sus permisos no tienen efecto. */
  enabled: boolean;
  permissions: { key: PermissionKey; description: string }[];
}

export interface RoleView {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  /** Rol Administrador: sus permisos no se editan. */
  locked: boolean;
  /** Puede incluir "*" (solo el rol Administrador). */
  permissions: string[];
  /** null en roles de sistema (se asignan por tipo de cuenta). */
  assignedUsers: number | null;
  updatedAt: string;
}

export interface UserRolesView {
  userId: string;
  accountType: 'ADMIN' | 'USER';
  roles: RoleView[];
}

/** Códigos de error de autorización del backend. */
export const ACCESS_ERROR_CODES = new Set([
  'MODULE_NOT_ENABLED',
  'SUBSCRIPTION_INACTIVE',
  'PERMISSION_DENIED',
]);
