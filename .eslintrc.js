module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Los colores salen de la paleta de cada sala en tiempo de ejecución (useTheme): los
    // estilos dinámicos van en línea; los estáticos, en StyleSheet.create de cada componente.
    'react-native/no-inline-styles': 'off',
    // `void promesa` marca a propósito las tareas que se lanzan sin esperar (fire-and-forget).
    'no-void': 'off',
  },
  overrides: [
    {
      // Conversión de colores #RRGGBB (misma lógica que la web).
      files: ['src/shared/theme/palette.ts', 'src/ranking/lib/leagues.ts'],
      rules: { 'no-bitwise': 'off' },
    },
  ],
};
