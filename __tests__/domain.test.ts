/**
 * Pruebas de la lógica de dominio que debe comportarse igual que la web y el backend.
 */
import { rewriteIncomingUrl } from '@/app/navigation/linking';
import { progressAt } from '@/board/lib/bingo';
import { classify, leagueProgress, type League } from '@/ranking/lib/leagues';
import {
  absoluteUrl,
  isValidTenantKey,
  normalizeTenantInput,
  originFor,
  watchUrlFor,
} from '@/shared/config/app.config';
import {
  formatSignedSoles,
  formatSoles,
  parseSolesToCents,
} from '@/shared/lib/money';
import { metaOf, optionLabel } from '@/shared/lib/ludo';
import { themeFromPalette, DEFAULT_THEME } from '@/shared/theme/palette';
import type { BingoDraw, RankingEntry } from '@/shared/types/api';

describe('sala (tenant) y URLs de producción', () => {
  test('normaliza lo que escribe el jugador', () => {
    expect(normalizeTenantInput('  Pequitas ')).toBe('pequitas');
    expect(normalizeTenantInput('https://pequitas.remcode.pe/jugar?u=a')).toBe(
      'pequitas',
    );
    expect(normalizeTenantInput('pequitas.remcode.pe')).toBe('pequitas');
  });
  test('valida el subdominio', () => {
    expect(isValidTenantKey('ludito-king')).toBe(true);
    expect(isValidTenantKey('-mal')).toBe(false);
    expect(isValidTenantKey('con espacio')).toBe(false);
  });
  test('usa el mismo origen que la web', () => {
    expect(originFor('demo')).toBe('https://demo.remcode.pe');
    expect(watchUrlFor('demo', 'ref-1')).toBe(
      'https://demo.remcode.pe/ver?ref=ref-1',
    );
    expect(absoluteUrl('demo', '/api/media/t/logo.png')).toBe(
      'https://demo.remcode.pe/api/media/t/logo.png',
    );
    expect(absoluteUrl('demo', 'data:image/png;base64,AA')).toBe(
      'data:image/png;base64,AA',
    );
  });
  test('reescribe el enlace personal de la web a la ruta interna', () => {
    expect(
      rewriteIncomingUrl('https://pequitas.remcode.pe/jugar?u=juan&pin=123456'),
    ).toBe('ludolive://jugar?u=juan&pin=123456&sala=pequitas');
    expect(rewriteIncomingUrl('ludolive://jugar?sala=demo')).toBe(
      'ludolive://jugar?sala=demo',
    );
  });
});

describe('dinero (mismo formato que la web)', () => {
  test('formatea soles', () => {
    expect(formatSoles(123456)).toBe('S/ 1,234.56');
    expect(formatSignedSoles(-600)).toBe('-S/ 6.00');
    expect(formatSignedSoles(400)).toBe('+S/ 4.00');
    expect(formatSignedSoles(0)).toBe('S/ 0.00');
  });
  test('interpreta montos escritos', () => {
    expect(parseSolesToCents('10,50')).toBe(1050);
    expect(parseSolesToCents('abc')).toBeNaN();
  });
});

describe('colores del tablero', () => {
  test('Ludo y bolillas del Bingo', () => {
    expect(metaOf('RED').label).toBe('Rojo');
    expect(optionLabel('BLUE')).toBe('Celeste');
    expect(optionLabel('7')).toBe('del 7');
  });
});

describe('ligas (misma regla que el backend)', () => {
  const leagues: League[] = [
    {
      id: 'a',
      name: 'Diamante',
      fromPosition: 1,
      toPosition: 3,
      targetPoints: 100,
      prizeCents: 5000,
      color: '#00ffff',
      sortOrder: 1,
    },
    {
      id: 'b',
      name: 'Oro',
      fromPosition: 4,
      toPosition: 10,
      targetPoints: 100,
      prizeCents: 2000,
      color: '#ffd700',
      sortOrder: 2,
    },
  ];
  const ranking: RankingEntry[] = Array.from({ length: 12 }, (_, i) => ({
    position: i + 1,
    userId: `u${i + 1}`,
    displayName: `J${i + 1}`,
    rankingPoints: 1200 - i * 100,
    points: 0,
  }));
  test('clasifica por puesto (solo top 10)', () => {
    expect(classify(leagues, 2)?.name).toBe('Diamante');
    expect(classify(leagues, 7)?.name).toBe('Oro');
    expect(classify(leagues, 11)).toBeNull();
  });
  test('calcula lo que falta para la liga siguiente', () => {
    const p = leagueProgress(leagues, ranking, 'u5', 800);
    expect(p.league?.name).toBe('Oro');
    expect(p.next?.name).toBe('Diamante');
    expect(p.toNext).toBe(1000 - 800 + 1);
  });
});

describe('sorteo del Bingo (mismo reloj que la web)', () => {
  const draw: BingoDraw = {
    draws: [3, 5, 3, 3],
    regular: 4,
    drawMs: 1000,
    startedAt: '2026-01-01T00:00:00.000Z',
    serverNow: '2026-01-01T00:00:00.000Z',
    winCount: 3,
  };
  test('revela bolillas según el tiempo', () => {
    expect(progressAt(draw, 0).revealed).toBe(0);
    // Cada bolilla tarda max(700, drawMs*0.55) = 700 ms en caer: la tercera cae a los 2700 ms.
    expect(progressAt(draw, 2600).revealed).toBe(2);
    const mid = progressAt(draw, 2800);
    expect(mid.revealed).toBe(3);
    expect(mid.counts.get(3)).toBe(2);
    const end = progressAt(draw, 10_000);
    expect(end.done).toBe(true);
    expect(end.leaders).toEqual([3]);
  });
});

describe('paleta de la sala', () => {
  test('sin paleta válida usa la por defecto', () => {
    expect(themeFromPalette(null)).toBe(DEFAULT_THEME);
    expect(
      themeFromPalette({
        dominant: '#06140f',
        secondary: '#10b981',
        accent: '#fbbf24',
      }).gold,
    ).toBe('#fbbf24');
  });
});
