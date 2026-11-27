import {
  CommonActions,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useEffect } from 'react';
import { View } from 'react-native';
import {
  isValidTenantKey,
  normalizeTenantInput,
} from '@/shared/config/app.config';
import { useFeedStore } from '../store/feedStore';

/**
 * `ludolive://sala/<subdominio>` (aviso push del en vivo, botón "Abrir la app" de la web):
 * lleva el feed a esa sala y se cierra sola.
 */
export function SalaLinkScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ SalaLink: { sala?: string } }, 'SalaLink'>>();
  const sala = normalizeTenantInput(route.params?.sala ?? '');

  useEffect(() => {
    if (isValidTenantKey(sala)) useFeedStore.getState().focusRoom(sala);
    if (navigation.canGoBack()) navigation.goBack();
    navigation.dispatch(
      CommonActions.navigate({ name: 'Main', params: { screen: 'Feed' } }),
    );
  }, [sala, navigation]);

  return <View />;
}
