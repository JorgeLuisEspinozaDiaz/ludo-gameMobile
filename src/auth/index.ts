// Feature "auth": sesión por sala, ingreso con PIN o solicitud de acceso, sesión única y permisos.
export { useAccess } from './hooks/useAccess';
export { brandTitle, type TenantPublicInfo } from './lib/tenant';
export {
  AccessLinkScreen,
  type AccessLinkParams,
} from './screens/AccessLinkScreen';
export { PlaySheet } from './components/PlaySheet';
export { TenantErrorOverlay } from './components/TenantErrorOverlay';
export { useSessionStore } from './store/sessionStore';
