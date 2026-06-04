import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchFaceitPlayer } from './faceitClient.js';
import { resolveFaceitLookup } from './faceitAliases.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const dbPath = path.join(rootDir, 'db.json');
const envPath = path.join(rootDir, '.env');

const loadEnvFile = async () => {
  try {
    const env = await fs.readFile(envPath, 'utf8');
    for (const line of env.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const [key, ...valueParts] = trimmed.split('=');
      if (!process.env[key]) {
        process.env[key] = valueParts.join('=').replace(/^["']|["']$/g, '');
      }
    }
  } catch {
  }
};

const shouldSkipUser = (user) => {
  const name = String(user.name || '').toLowerCase();
  const email = String(user.email || '').toLowerCase();

  return (
    name.includes('админ') ||
    name.includes('admin') ||
    name.includes('mefodis') ||
    name.includes('мефодис') ||
    email.includes('admin') ||
    email.includes('safutdinov29')
  );
};

const mergeFaceitProfile = (user, profile, lookup) => ({
  ...user,
  faceitUrl: profile.faceitUrl,
  faceitVerified: true,
  faceitPlayerId: profile.faceitPlayerId,
  faceitNickname: profile.faceitNickname || lookup,
  faceitAvatar: profile.faceitAvatar || user.faceitAvatar || '',
  faceitCountry: profile.faceitCountry || user.faceitCountry || '',
  faceitLevel: profile.faceitLevel || '',
  faceitElo: profile.faceitElo || '',
  faceitAdr: profile.faceitAdr || '',
  faceitKd: profile.faceitKd || '',
  faceitWinRate: profile.faceitWinRate || '',
  faceitMatches: profile.faceitMatches || '',
  elo: profile.faceitElo ? String(profile.faceitElo) : 'ELO не подтверждён',
  avatar: profile.faceitAvatar || profile.avatar || user.avatar || '/strogo.jpg',
});

const main = async () => {
  await loadEnvFile();

  if (!process.env.FACEIT_API_KEY) {
    console.error('FACEIT_API_KEY не указан. Добавьте его в .env');
    process.exit(1);
  }

  const db = JSON.parse(await fs.readFile(dbPath, 'utf8'));
  const users = Array.isArray(db.users) ? db.users : [];

  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const user of users) {
    if (shouldSkipUser(user)) {
      skipped += 1;
      continue;
    }

    const lookup = resolveFaceitLookup(user);

    if (!lookup) {
      skipped += 1;
      continue;
    }

    try {
      const profile = await fetchFaceitPlayer({ nickname: lookup, game: 'cs2' });
      Object.assign(user, mergeFaceitProfile(user, profile, lookup));
      updated += 1;
      console.log(`✓ ${user.name} → ${profile.faceitNickname} | ELO ${profile.faceitElo || '—'} | Level ${profile.faceitLevel || '—'}`);
    } catch (error) {
      failed += 1;
      console.log(`✗ ${user.name} (${lookup}) — ${error.message}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  await fs.writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, 'utf8');

  console.log('\nГотово.');
  console.log(`Обновлено: ${updated}`);
  console.log(`Пропущено: ${skipped}`);
  console.log(`Ошибок FACEIT: ${failed}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
