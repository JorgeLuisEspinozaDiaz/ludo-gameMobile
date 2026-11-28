import type { NavigatorScreenParams } from '@react-navigation/native';
import type { AccessLinkParams } from '@/auth';

/**
 * Mapa de navegación de la app LudoLive (todas las salas):
 *   RootStack (Native Stack)
 *     ├─ Main → Drawer (menú lateral: mochila de la sala visible y "Mis salas")
 *     │          ├─ Feed           (salas en vivo, una por pantalla, tipo TikTok)
 *     │          ├─ Backpack → Stack (JS) (Mochila → Movimientos / Bonos / Referidos)
 *     │          ├─ Rewards        (premios y liga)
 *     │          ├─ Ranking  → Stack (JS) (Ranking → Rondas → Detalle)
 *     │          └─ Notifications
 *     ├─ AccessLink                (enlace personal /jugar?u=&pin=)
 *     └─ SalaLink                  (ludolive://sala/<subdominio>: aviso push, botón de la web)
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

export type DrawerParamList = {
  Feed: undefined;
  Backpack: NavigatorScreenParams<BackpackStackParamList> | undefined;
  Rewards: undefined;
  Ranking: NavigatorScreenParams<RankingStackParamList> | undefined;
  Notifications: undefined;
};

export type RootStackParamList = {
  Main: NavigatorScreenParams<DrawerParamList> | undefined;
  AccessLink: AccessLinkParams | undefined;
  SalaLink: { sala?: string } | undefined;
  /** Panel privado de las cuentas globales con corona (ludolive://dueno). */
  Owner: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
