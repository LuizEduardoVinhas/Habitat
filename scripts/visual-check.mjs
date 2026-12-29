import { chromium } from 'playwright';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const SHOTS = 'visual-check-shots';
mkdirSync(SHOTS, { recursive: true });

const env = {};
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) env[match[1]] = match[2].trim();
  }
}

const USERS = [
  {
    label: 'teacher',
    email: 'conversation.teacher@example.invalid',
    password: env.CONVERSATION_TEST_TEACHER_PASSWORD,
    expectedPath: '/admin/dashboard',
    pages: ['/admin/dashboard', '/admin/appointments', '/admin/materials', '/admin/submissions', '/admin/students', '/admin/research-blocks'],
  },
  {
    label: 'student',
    email: 'conversation.student@example.invalid',
    password: env.CONVERSATION_TEST_STUDENT_PASSWORD,
    expectedPath: '/student/dashboard',
    pages: ['/student/dashboard', '/student/submissions', '/student/tutor'],
  },
  {
    label: 'guardian',
    email: 'conversation.guardian@example.invalid',
    password: env.CONVERSATION_TEST_GUARDIAN_PASSWORD,
    expectedPath: '/guardian/dashboard',
    pages: ['/guardian/dashboard'],
  },
];

const PUBLIC = ['/', '/login', '/cadastro', '/agendar'];
const results = [];
let shot = 0;

async function visit(page, route, label) {
  const response = await page.goto(BASE + route, { waitUntil: 'networkidle' }).catch(() => null);
  const status = response ? response.status() : 'SEM RESPOSTA';
  const finalPath = new URL(page.url()).pathname;
  const file = path.join(SHOTS, `${String(++shot).padStart(2, '0')}-${label}${route.replaceAll('/', '-')}.png`);
  let screenshotError = '';
  try {
    await page.screenshot({ path: file, fullPage: true });
  } catch (error) {
    screenshotError = error.message;
  }
  results.push({ label, route, status, finalPath, screenshotError });
  console.log(`${status}  [${label}] ${route}${finalPath !== route ? ` -> ${finalPath}` : ''}`);
  if (screenshotError) console.error(`Falha ao salvar captura: ${file} (${screenshotError})`);
  await page.waitForTimeout(1200);
}

const browser = await chromium.launch({ headless: false, slowMo: 250 });
const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
const page = await context.newPage();

try {
  console.log('--- páginas públicas ---');
  for (const route of PUBLIC) await visit(page, route, 'public');

  for (const user of USERS) {
    if (!user.password) {
      console.log(`PULADO [${user.label}]: senha não encontrada no .env`);
      results.push({ label: user.label, route: 'login', status: 'SENHA AUSENTE', finalPath: '' });
      continue;
    }

    console.log(`--- ${user.label} ---`);
    await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"], input[name="email"]', user.email);
    await page.fill('input[type="password"], input[name="password"]', user.password);
    await Promise.all([
      page.waitForLoadState('networkidle').catch(() => {}),
      page.click('button[type="submit"], input[type="submit"]'),
    ]);
    await page.waitForTimeout(1500);
    const loginPath = new URL(page.url()).pathname;
    const loginStatus = loginPath === user.expectedPath ? 200 : 'LOGIN FALHOU';
    results.push({ label: user.label, route: 'login', status: loginStatus, finalPath: loginPath });
    console.log(`login [${user.label}] -> ${loginPath} (${loginStatus})`);

    for (const route of user.pages) await visit(page, route, user.label);

    await page.evaluate(async () => {
      const csrf = await fetch('/api/auth/csrf').then((response) => response.json()).catch(() => null);
      await fetch('/api/auth/logout', {
        method: 'DELETE',
        headers: csrf?.data?.csrfToken ? { 'x-csrf-token': csrf.data.csrfToken } : {},
      }).catch(() => {});
    }).catch(() => {});
  }

  console.log('\n--- resumo ---');
  for (const result of results) {
    console.log(`${result.status}  [${result.label}] ${result.route}${result.finalPath && result.finalPath !== result.route ? ` -> ${result.finalPath}` : ''}`);
  }
  const bad = results.filter((result) =>
    result.status !== 200 ||
    (result.label !== 'public' && result.route !== 'login' && result.finalPath === '/login') ||
    result.screenshotError,
  );
  for (const result of bad) {
    console.error(`Falha: ${JSON.stringify(result)}`);
  }
  console.log(bad.length
    ? `\n${bad.length} verificacao(oes) falharam. Capturas em ${SHOTS}/`
    : `\nTudo 200 e logins confirmados. Capturas em ${SHOTS}/`);
  console.log('Navegador aberto por 20s para inspecao; fecha sozinho depois.');
  await page.waitForTimeout(20000);
  process.exitCode = bad.length ? 1 : 0;
} finally {
  await browser.close();
}
