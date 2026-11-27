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
| `directoryOrigin` | `https://app.remcode.pe`: directorio de salas del feed (`GET /api/directory/live`) |
| `directoryFallbackTenants` | Si el host de plataforma no responde, el mismo endpoint en estas salas |
| `fixedTenant` | `null` en LudoLive (todas las salas). Con un valor: app de una sola sala |
| `apiOriginOverride` | Solo desarrollo: p. ej. `http://10.0.2.2:8080` (docker-compose local desde el emulador) |

| Qué | Web | App |
|---|---|---|
| Sala | subdominio | la página visible del feed (todas las salas, deslizando) |
| REST | `/api/...` + `x-tenant-id` + `Bearer` | `https://<sala>.remcode.pe/api/...` con los mismos headers |
| Tiempo real | `io({ auth: { token, tenant } })` | igual (`src/shared/realtime/socketClient.ts`) |
| Video | `POST /api/live/token` → `wss://…/livekit` | igual (`src/live-room/hooks/useLiveVideo.ts`) |
| Sesión | `localStorage` por sala | Keychain / Keystore por sala (`react-native-keychain`) |

La **sesión única** del backend se respeta por sala: si el jugador está dentro en la web y pone
su PIN en la app, la app pregunta "¿Usarla aquí?" y reintenta con `takeover: true`; la web recibe
`session:moved` y se cierra. "Salir de <sala>" llama a `POST /auth/logout` para liberarla.

## Feed de salas (inicio)

- Al abrir: splash nativo con la marca → `GET /api/directory/live` → feed vertical tipo TikTok,
  una sala por pantalla, **la de más corazones primero** (`src/rooms-feed`).
- Solo la página visible es la sala activa (`sessionStore.selectTenant`, 400 ms después de dejar
  de deslizar): su sesión guardada, su socket (como jugador o como invitado) y su video. Las demás
  muestran una vista previa liviana (imagen de espera, logo, EN VIVO / cuenta regresiva).
- **Sin cuenta en la sala**: video, corazones y solo el botón **Jugar** → hoja con PIN o
  "¿No tienes PIN? Solicita acceso" (nombre, celular, mensaje). El token secreto de la solicitud
  queda en el Keychain: al aprobarse, la app entra sola (socket `access:approved` o
  `POST /public/access-requests/:id/claim` al abrir/volver a la app) y guarda la sesión.
- **Con cuenta**: la sala completa (tablero, chat, rondas…). El ícono de usuario (izquierda) abre
  el menú con la **mochila de la sala visible**; al deslizar cambia sola. "Mis salas" salta a
  cualquier sala donde tengas cuenta.

## Avisos push del en vivo (FCM)

El backend avisa "va a empezar" (con **cuenta regresiva** en la notificación) y "ya empezó" solo
a los celulares con **cuenta en esa sala**. La app registra el celular en **todas** las salas de
"Mis salas" (`POST /push/native/subscribe` con la sesión guardada de cada sala) al abrirse, al
conceder el permiso, al entrar a una sala nueva y al volver a primer plano; lo renueva cada 12 h
o si cambió el token FCM, y lo borra al salir de la sala
(`src/notifications/hooks/useNativePushRegistration.ts`). La notificación la arma el código nativo (`push/LudoMessagingService.kt`), aunque la app
esté cerrada; tocarla abre `ludolive://sala/<sala>`.

Para activarlos (una vez):
1. Crea un proyecto en Firebase y agrega una app Android con el paquete `pe.remcode.ludolive`.
2. Descarga `google-services.json` a `android/app/`. Sin ese archivo la app compila y funciona,
   solo sin avisos.
3. En Firebase → Configuración → Cuentas de servicio, genera una clave privada (JSON) y ponla en
   el servidor como `FCM_SERVICE_ACCOUNT_FILE=/ruta/clave.json` (o el JSON en base64 en
   `FCM_SERVICE_ACCOUNT`). Es secreta: no va al repo.

## Firmar y publicar el APK

1. Crea la clave de firma **una sola vez** y guarda un respaldo fuera del PC (si se pierde, nadie
   puede actualizar la app sin desinstalarla):
   `keytool -genkeypair -v -keystore ludolive-release.keystore -alias ludolive -keyalg RSA -keysize 2048 -validity 10000`
2. En `%USERPROFILE%\.gradle\gradle.properties` (no en el repo):
   `LUDOLIVE_UPLOAD_STORE_FILE`, `LUDOLIVE_UPLOAD_STORE_PASSWORD`, `LUDOLIVE_UPLOAD_KEY_ALIAS`,
   `LUDOLIVE_UPLOAD_KEY_PASSWORD`, y en cada versión nueva `LUDOLIVE_VERSION_CODE` (+1) y
   `LUDOLIVE_VERSION_NAME`.
3. `cd android && gradlew assembleRelease` (solo ARM: ~67 MB; sin el emulador abierto). En Windows,
   si el proyecto está en una ruta larga, los intermedios de C++ van a `C:\.lcx\ludolive` (límite de
   260 caracteres de ninja); se puede cambiar con `LUDOLIVE_CXX_DIR`.
4. `npm run publish:apk` → `../descargas/LudoLive-<versión>.apk` + `ludolive.json`. Sube la
   carpeta `descargas/` al servidor: nginx la sirve en `/descargas/` y el botón Instalar de /ver
   (Android) la ofrece junto al acceso directo.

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

El permiso de notificaciones se pide en la última pantalla de la **bienvenida** (primer arranque,
`src/onboarding`) o, si se saltó, una sola vez al entrar a la sala; luego se gestiona desde
**Menú → Notificaciones**. Android: `POST_NOTIFICATIONS` en el manifest. iOS:
`setup_permissions(['Notifications'])` en el Podfile.

## Navegación

```
RootStack (Native Stack)
├─ Main → Drawer (PlayerDrawerContent: mochila de la sala visible + Mis salas)
│         ├─ Feed           salas en vivo, una por pantalla (tipo TikTok)
│         ├─ Mochila → Stack (Inicio · Cuenta · Bonos · Referidos)   con cuenta
│         ├─ Premios                                                  con cuenta
│         ├─ Ranking → Stack (Ranking · Rondas · Detalle)            con cuenta
│         └─ Notificaciones
├─ AccessLink                     enlace personal (/jugar?u=&pin=)
└─ SalaLink                       ludolive://sala/<sala> (aviso push, botón de la web)
```

El botón del jugador (avatar + ☰, arriba a la izquierda) abre el Drawer con su nombre,
usuario, sala, liga, puesto, saldo, puntos y puntos de ranking (cifras animadas con Reanimated
según el progreso de apertura del menú).

### Enlaces

- `https://<sala>.remcode.pe/jugar?u=usuario&pin=123456` (el enlace personal de la web).
  Android lo declara en el manifest (sin `assetlinks.json` pregunta con qué abrirlo).
- `ludolive://jugar?sala=<sala>&u=usuario&pin=123456`
- `ludolive://sala/<sala>`: el feed salta a esa sala (avisos push, "Abrir la app" de /ver).

## Animaciones (Reanimated)

Botones con rebote, entrada de pantallas y tarjetas, toasts, bottom sheet con gesto para
cerrar (Gesture Handler 3, hilo de UI), corazones flotantes del "me gusta", casillas compradas
que aparecen con zoom, ranking que se reordena con transición, contador de saldo/puntos,
íconos de pestañas, banner del ganador de la ronda y Drawer animado según su progreso.

## Pendiente

- Avisos push en iOS (APNs): hoy solo Android (FCM).
- Panel de organizador y herramientas de moderación: quedan en la web.
