// Feature "auth": sala (tenant), ingreso con PIN, sesión única y permisos del plan.
export { useAccess } from './hooks/useAccess';
export { usePinLogin } from './hooks/usePinLogin';
export { brandTitle, type TenantPublicInfo } from './lib/tenant';
export {
  AccessLinkScreen,
  type AccessLinkParams,
} from './screens/AccessLinkScreen';
export { PinLoginScreen } from './screens/PinLoginScreen';
export { SelectRoomScreen } from './screens/SelectRoomScreen';
export { TenantErrorOverlay } from './components/TenantErrorOverlay';
export { useSessionStore } from './store/sessionStore';
