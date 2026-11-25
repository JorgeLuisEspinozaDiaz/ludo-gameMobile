# LudoLive Player · React Native (CLI)

App nativa del **jugador**, espejo de la experiencia de `/jugar` en la web. Se conecta a la
**API de producción actual** con los **mismos endpoints REST, el mismo Socket.io y la misma
sala de video LiveKit** que el frontend web, así el jugador tiene la misma identidad, saldo,
puntos y premios en la web y en el celular.

- React Native **0.88.1** (CLI, nueva arquitectura, Hermes) · React 19.3 · TypeScript estricto
- Navegación: **React Navigation 7** — Native Stack, Stack, Bottom Tabs y Drawer
- Animaciones: **Reanimated 4** (+ Worklets) y **Gesture Handler 3**
- Datos: **React Query 5** (REST) · **Zustand 5** (estado global y tiempo real) · socket.io-client
- Permisos: **react-native-permissions** (notificaciones) con un hook reutilizable
- Video: **LiveKit React Native** (WebRTC nativo, solo recepción)

## Arranque

Requisitos: Node ≥ 22.11, JDK 17, Android SDK (Android Studio) y un emulador o celular con
depuración USB. iOS requiere macOS + Xcode (`cd ios && bundle exec pod install`).

```bash
npm install
npm start            # Metro
npm run android      # compila e instala en el emulador / celular conectado
npm run ios          # (macOS)
```

> **Windows:** mantén el proyecto en una ruta corta (como `C:\dev\LudoLivePlayer`). Reanimated,
> Worklets y Screens compilan C++ y las rutas largas superan el límite de 260 caracteres.

Calidad:

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm test             # jest (lógica de dominio: sala/URLs, dinero, ligas, Bingo, paleta)
```

## Conexión con producción

`src/shared/config/app.config.ts`:

| Opción | Uso |
|---|---|
| `baseDomain` | `remcode.pe` → cada sala es `https://<sala>.remcode.pe` |
| `fixedTenant` | App de una sola sala (marca blanca): salta "Elige tu sala" |
| `apiOriginOverride` | Solo desarrollo: p. ej. `http://10.0.2.2:8080` (docker-compose local desde el emulador) |

| Qué | Web | App |
|---|---|---|
| Sala | subdominio | el jugador escribe la sala una vez (o llega en el enlace) |
| REST | `/api/...` + `x-tenant-id` + `Bearer` | `https://<sala>.remcode.pe/api/...` con los mismos headers |
| Tiempo real | `io({ auth: { token, tenant } })` | igual (`src/shared/realtime/socketClient.ts`) |
| Video | `POST /api/live/token` → `wss://…/livekit` | igual (`src/live-room/hooks/useLiveVideo.ts`) |
| Sesión | `localStorage` por sala | Keychain / Keystore por sala (`react-native-keychain`) |

La **sesión única** del backend se respeta: si el jugador está dentro en la web, la app muestra
el aviso `SESSION_ACTIVE`; "Cerrar sesión" llama a `POST /auth/logout` para liberarla.

## Arquitectura: Screaming Architecture + Atomic Design

La carpeta `src/` "grita" el negocio: cada dominio del jugador es una carpeta con su UI, su
estado y su acceso a datos. Lo compartido (sin reglas de negocio) vive en `shared/`.

```
src/
├─ app/                    Composición: providers, navegación y conexión en tiempo real
│  ├─ App.tsx              GestureHandler · SafeArea · React Query · NavigationContainer
│  ├─ navigation/          RootNavigator (Native Stack) · MainDrawer · MainTabs · stacks (JS Stack) · linking
│  └─ realtime/            useRealtimeSession: abre el socket y registra los eventos de cada dominio
├─ auth/                   Sala (tenant), ingreso con PIN, enlace personal, sesión y permisos del plan
├─ live-room/              En vivo: video LiveKit, chat, me gusta, audiencia (pantalla "En vivo")
├─ board/                  Ronda: tablero Ludo/Bingo, comprar, cerrar fila/todo, liberar, regalar
├─ backpack/               Mochila: saldo, cobro, movimientos, bonos, asistencia y referidos
├─ rewards/                Premios: canjes por puntos y premio de liga
├─ ranking/                Ranking, ligas y rondas del en vivo
├─ challenges/             Retos de la sala
├─ player-profile/         Menú lateral (Drawer) con la información del jugador
├─ notifications/          Permiso de notificaciones (hook + tarjeta + pantalla)
└─ shared/
   ├─ api/                 httpClient · queryClient · useApiQuery / useApiMutation (React Query)
   ├─ realtime/            Socket.io: openSocket, emitAck, scopedOn
   ├─ permissions/         usePermissionState / usePermission (react-native-permissions)
   ├─ storage/             secureStorage (Keychain) · preferences (AsyncStorage)
   ├─ theme/               paleta de la sala (60/30/10, mismo cálculo que la web) y tokens
   ├─ types/api.ts         Contratos REST/Socket copiados tal cual de la web
   ├─ lib/                 dinero, colores del tablero
   └─ ui/                  Atomic Design
      ├─ atoms/            AppText, Button, IconButton, Icon, Avatar, Badge, Gem, ProgressBar,
      │                    TextField, Surface, AnimatedCounter
      ├─ molecules/        StatTile, ListItem, SegmentedTabs, QuantityStepper, NoticeBanner,
      │                    SectionHeader, EmptyState
      ├─ organisms/        BottomSheet (deslizar para cerrar), Dialog, ToastHost, ScreenHeader
      └─ templates/        ScreenTemplate, AuthTemplate
```

Cada dominio sigue la misma forma (crece sin tocar los demás):

```
<dominio>/
├─ api/           hooks de React Query de sus endpoints
├─ store/         store de Zustand + bind<Dominio>Realtime(on) con sus eventos de socket
├─ components/    organismos propios del dominio (usan shared/ui)
├─ screens/       pantallas
└─ index.ts       API pública del dominio (lo que otros pueden importar)
```

### Reglas

- `shared/` no importa de ningún dominio. Los dominios importan de `shared/` y de la API
  pública (`index.ts`) de otros dominios.
- Estado del servidor por **REST** → React Query (`useApiQuery` / `useApiMutation`); las claves
  llevan la sala, así los datos de una sala nunca se mezclan con otra.
- Estado empujado por **Socket.io** → store de Zustand del dominio. Los eventos que invalidan
  datos REST llaman a `invalidateApi([...])` (p. ej. `withdrawal:resolved` → `['withdrawals']`).
- La UI se arma con `shared/ui`; un dominio solo crea componentes propios cuando hay negocio.

### Hook reutilizable de API

```ts
// lectura
const { data } = useApiQuery<WithdrawalRequest[]>(['withdrawals'], '/withdrawals/me');
// escritura (invalida, avisa y maneja errores)
const request = useApiMutation<{ amountCents: number }>({
  path: '/withdrawals/me',
  invalidate: [['withdrawals']],
  successMessage: 'Solicitud enviada',
});
request.mutate({ amountCents: 1500 });
```

### Hook reutilizable de permisos

```ts
const notifications = useNotificationPermission(); // checkNotifications / requestNotifications
const camera = usePermission(PERMISSIONS.ANDROID.CAMERA); // cualquier permiso del catálogo
if (!notifications.granted) await notifications.request(); // si está bloqueado abre Ajustes
```

El permiso de notificaciones se pide una sola vez al entrar a la sala y luego se gestiona
desde **Menú → Notificaciones**. Android: `POST_NOTIFICATIONS` en el manifest. iOS:
`setup_permissions(['Notifications'])` en el Podfile.

## Navegación

```
RootStack (Native Stack)
├─ SelectRoom · PinLogin          sin sesión
├─ AccessLink                     enlace personal (/jugar?u=&pin=)
└─ Main → Drawer (PlayerDrawerContent: información del jugador)
          ├─ Home → Bottom Tabs
          │     ├─ En vivo
          │     ├─ Mochila → Stack (Inicio · Cuenta · Bonos · Referidos)
          │     ├─ Premios
          │     └─ Ranking → Stack (Ranking · Rondas · Detalle)
          └─ Notificaciones
```

El botón del jugador (avatar + ☰, arriba a la izquierda) abre el Drawer con su nombre,
usuario, sala, liga, puesto, saldo, puntos y puntos de ranking (cifras animadas con Reanimated
según el progreso de apertura del menú).

### Enlaces

- `https://<sala>.remcode.pe/jugar?u=usuario&pin=123456` (el enlace personal de la web).
  Android lo declara en el manifest (sin `assetlinks.json` pregunta con qué abrirlo).
- `ludolive://jugar?sala=<sala>&u=usuario&pin=123456`

## Animaciones (Reanimated)

Botones con rebote, entrada de pantallas y tarjetas, toasts, bottom sheet con gesto para
cerrar (Gesture Handler 3, hilo de UI), corazones flotantes del "me gusta", casillas compradas
que aparecen con zoom, ranking que se reordena con transición, contador de saldo/puntos,
íconos de pestañas, banner del ganador de la ronda y Drawer animado según su progreso.

## Pendiente

- Notificaciones push: el permiso ya se pide, pero el backend solo envía Web Push (VAPID).
  Para avisos con la app cerrada hay que registrar el token FCM/APNs en el backend.
- Panel de organizador y herramientas de moderación: quedan en la web.
