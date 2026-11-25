/**
 * @format
 */
// LiveKit (WebRTC) registra sus globals ANTES que cualquier otro módulo de la app.
import { registerGlobals } from '@livekit/react-native';
import { AppRegistry } from 'react-native';
import App from './src/app/App';
import { name as appName } from './app.json';

registerGlobals();

AppRegistry.registerComponent(appName, () => App);
