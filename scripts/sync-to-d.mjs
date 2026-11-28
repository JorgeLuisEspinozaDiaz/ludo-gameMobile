/**
 * Sincroniza este repo (Desktop / git) → D:\LudoLivePlayer
 * para compilar Android en ruta corta.
 *
 * Uso: npm run sync:d
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(__dirname, '..');
const DST = process.env.LUDO_D_PATH || 'D:\\LudoLivePlayer';

function die(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function ok(msg) {
  console.log(`✓ ${msg}`);
}

function hashFile(file) {
  if (!fs.existsSync(file)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function robocopy(from, to, extraArgs = []) {
  fs.mkdirSync(to, { recursive: true });
  const args = [from, to, '/E', '/XO', '/NFL', '/NDL', '/NJH', '/NJS', '/nc', '/ns', '/np', ...extraArgs];
  const r = spawnSync('robocopy', args, { encoding: 'utf8', shell: true });
  // robocopy: 0-7 = success-ish; >=8 = failure
  const code = r.status ?? 1;
  if (code >= 8) {
    die(`robocopy falló (${code}): ${from} → ${to}\n${r.stdout || ''}\n${r.stderr || ''}`);
  }
  return code;
}

function copyFile(rel) {
  const s = path.join(SRC, rel);
  const d = path.join(DST, rel);
  if (!fs.existsSync(s)) return false;
  fs.mkdirSync(path.dirname(d), { recursive: true });
  fs.copyFileSync(s, d);
  return true;
}

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

if (!fs.existsSync(path.join(SRC, 'package.json'))) {
  die(`No parece el proyecto: ${SRC}`);
}

fs.mkdirSync(DST, { recursive: true });
ok(`Origen:  ${SRC}`);
ok(`Destino: ${DST}`);

const lockBefore = hashFile(path.join(DST, 'package-lock.json'));

const dirs = [
  ['src', 'src'],
  ['__tests__', '__tests__'],
  ['scripts', 'scripts'],
  ['android\\app\\src', 'android\\app\\src'],
  ['ios', 'ios'],
  ['.bundle', '.bundle'],
];

for (const [fromRel, toRel] of dirs) {
  const from = path.join(SRC, fromRel);
  const to = path.join(DST, toRel);
  if (!fs.existsSync(from)) continue;
  robocopy(from, to);
  ok(`carpeta ${fromRel}`);
}

const files = [
  'package.json',
  'package-lock.json',
  'app.json',
  'index.js',
  'metro.config.js',
  'babel.config.js',
  'tsconfig.json',
  'Gemfile',
  'jest.config.js',
  '.eslintrc.js',
  '.prettierrc.js',
  '.watchmanconfig',
  '.gitignore',
  'README.md',
  'android\\build.gradle',
  'android\\settings.gradle',
  'android\\gradle.properties',
  'android\\gradlew',
  'android\\gradlew.bat',
  'android\\app\\build.gradle',
  'android\\app\\google-services.json',
  'android\\app\\proguard-rules.pro',
  'android\\app\\debug.keystore',
  'android\\app\\CMakeLists.txt',
  'android\\gradle\\wrapper\\gradle-wrapper.properties',
  'android\\gradle\\wrapper\\gradle-wrapper.jar',
];

for (const rel of files) {
  if (copyFile(rel)) ok(`archivo ${rel}`);
}

const gitSrc = path.join(SRC, '.git');
if (fs.existsSync(gitSrc)) {
  robocopy(gitSrc, path.join(DST, '.git'));
  ok('.git');
}

// Quitar caches Android del destino (evitan rutas absolutas viejas)
for (const rel of ['android\\build', 'android\\app\\build', 'android\\app\\.cxx', 'android\\.gradle']) {
  rmrf(path.join(DST, rel));
}
ok('caches android limpias en D:');

const lockAfter = hashFile(path.join(DST, 'package-lock.json'));
const nodeModules = path.join(DST, 'node_modules');
const needInstall =
  !fs.existsSync(nodeModules) || (lockBefore && lockAfter && lockBefore !== lockAfter) || (!lockBefore && lockAfter);

if (needInstall) {
  console.log('→ npm install en D:\\LudoLivePlayer (package-lock cambió o no hay node_modules)...');
  const r = spawnSync('npm', ['install'], {
    cwd: DST,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  if (r.status !== 0) die('npm install falló en D:\\LudoLivePlayer');
  ok('npm install');
} else {
  ok('package-lock sin cambios (sin npm install)');
}

console.log('');
console.log('Listo. Para probar en el emulador:');
console.log('  cd /d/LudoLivePlayer');
console.log('  npm start');
console.log('  npm run android -- --active-arch-only');
console.log('');
console.log('O en una sola línea (Git Bash):');
console.log('  cd /d/LudoLivePlayer && npm run android -- --active-arch-only');
