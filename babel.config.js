module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Alias de la arquitectura: import { Button } from '@/shared/ui';
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: { '@': './src' },
        extensions: ['.ts', '.tsx', '.js', '.json'],
      },
    ],
    // Reanimated 4: el plugin de Worklets va SIEMPRE al final.
    'react-native-worklets/plugin',
  ],
};
