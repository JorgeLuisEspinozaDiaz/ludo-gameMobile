import type { NavigatorScreenParams } from '@react-navigation/native';
import type { AccessLinkParams } from '@/auth';

/**
 * Mapa de navegación:
 *   RootStack (Native Stack)
 *     ├─ SelectRoom / PinLogin          (sin sesión)
 *     ├─ AccessLink                     (enlace personal /jugar?u=&pin=)
 *     └─ Main → Drawer (menú con la información del jugador)
 *                ├─ Home → Bottom Tabs
 *                │     ├─ Live                    (sala en vivo)
 *                │     ├─ Backpack → Stack (JS)   (Mochila → Movimientos / Bonos / Referidos)
 *                │     ├─ Rewards                 (premios y liga)
 *                │     └─ Ranking  → Stack (JS)   (Ranking → Rondas → Detalle)
 *                └─ Notifications
 */
export type RankingStackParamList = {
  RankingHome: undefined;
  RoundsHistory: undefined;
  RoundDetail: { roundId: string };
};

export type BackpackStackParamList = {
  BackpackHome: undefined;
  Movements: undefined;
  Bonuses: undefined;
  Referrals: undefined;
};

export type MainTabParamList = {
  Live: undefined;
  Backpack: NavigatorScreenParams<BackpackStackParamList> | undefined;
  Rewards: undefined;
  Ranking: NavigatorScreenParams<RankingStackParamList> | undefined;
};

export type DrawerParamList = {
  Home: NavigatorScreenParams<MainTabParamList> | undefined;
  Notifications: undefined;
};

export type RootStackParamList = {
  SelectRoom: undefined;
  PinLogin: undefined;
  AccessLink: AccessLinkParams | undefined;
  Main: NavigatorScreenParams<DrawerParamList> | undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
