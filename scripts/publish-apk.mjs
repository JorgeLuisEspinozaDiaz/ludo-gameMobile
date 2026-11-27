#!/usr/bin/env node
/**
 * Prepara el APK de la app LudoLive para que /ver lo ofrezca en Android.
 *
 *   node scripts/publish-apk.mjs            (después de `gradlew assembleRelease`)
 *
 * Copia android/app/build/outputs/apk/release/app-release.apk a ../descargas/LudoLive-<versión>.apk
 * y escribe ../descargas/ludolive.json (versión, peso, sha256, paquete). Esa carpeta se sube tal
 * cual al servidor (volumen ./descargas de docker-compose: nginx la sirve en /descargas/).
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apkDir = join(root, 'android/app/build/outputs/apk/release');
const apk = join(apkDir, 'app-release.apk');
const meta = join(apkDir, 'output-metadata.json');
const out = resolve(root, '../descargas');

if (!existsSync(apk) || !existsSync(meta)) {
  console.error('No hay APK de release. Compila primero: cd android && gradlew assembleRelease');
  process.exit(1);
}

const { applicationId, elements } = JSON.parse(readFileSync(meta, 'utf8'));
const { versionCode, versionName } = elements[0];
if (applicationId !== 'pe.remcode.ludolive') {
  console.error(`Paquete inesperado (${applicationId}): ¿compilaste la app LudoLive?`);
  process.exit(1);
}

const bytes = readFileSync(apk);
const file = `LudoLive-${versionName}.apk`;
mkdirSync(out, { recursive: true });
copyFileSync(apk, join(out, file));
const release = {
  versionName,
  versionCode,
  bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
  url: `/descargas/${file}`,
  package: applicationId,
  publishedAt: new Date().toISOString(),
};
writeFileSync(join(out, 'ludolive.json'), `${JSON.stringify(release, null, 2)}\n`);
console.log(`Listo: ${file} (${(bytes.length / 1_048_576).toFixed(1)} MB) + ludolive.json en ${out}`);
console.log('Sube la carpeta "descargas" al servidor (junto a docker-compose.yml).');
