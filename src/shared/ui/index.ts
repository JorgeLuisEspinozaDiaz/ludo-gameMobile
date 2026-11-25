/**
 * Kit de interfaz (Atomic Design):
 *   atoms      → AppText, Button, Icon, Avatar, Gem, ProgressBar…
 *   molecules  → StatTile, ListItem, SegmentedTabs, QuantityStepper, NoticeBanner…
 *   organisms  → BottomSheet, Dialog, ToastHost, ScreenHeader
 *   templates  → ScreenTemplate, AuthTemplate
 * Las features (auth, live-room, backpack…) arman sus pantallas con estas piezas.
 */
export * from './atoms';
export * from './molecules';
export * from './organisms';
export * from './templates';
