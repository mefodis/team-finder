import http from 'node:http';
import { URL } from 'node:url';
import { fetchFaceitPlayer } from './faceitClient.js';
import { resolveFaceitLookup } from './faceitAliases.js';
import { createUserId, hashPassword, sanitizeUser, verifyPassword } from './authUtils.js';
import fs from 'node:fs';
import path from 'node:path';

const loadEnvFile = () => {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const [key, ...valueParts] = trimmed.split('=');
    if (!process.env[key]) {
      process.env[key] = valueParts.join('=').replace(/^['\"]|['\"]$/g, '');
    }
  }
};

loadEnvFile();

const PORT = Number(process.env.PORT || 5050);

const readJsonBody = (req) => new Promise((resolve, reject) => {
  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 1_000_000) {
      req.destroy();
      reject(new Error('Слишком большой запрос'));
    }
  });
  req.on('end', () => {
    if (!body) {
      resolve({});
      return;
    }
    try {
      resolve(JSON.parse(body));
    } catch {
      reject(new Error('Некорректный JSON'));
    }
  });
  req.on('error', reject);
});

const dbPath = () => path.resolve(process.cwd(), 'db.json');

const readDb = () => JSON.parse(fs.readFileSync(dbPath(), 'utf8'));

const writeDb = (db) => {
  fs.writeFileSync(dbPath(), `${JSON.stringify(db, null, 2)}\n`, 'utf8');
};

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

const sendJson = (res, status, payload) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  });
  res.end(JSON.stringify(payload));
};

const shouldSkipSyncUser = (user) => {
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

const syncFaceitDb = async () => {
  const dbFilePath = dbPath();
  const db = JSON.parse(fs.readFileSync(dbFilePath, 'utf8'));
  const users = Array.isArray(db.users) ? db.users : [];
  const report = { updated: 0, skipped: 0, failed: [] };

  for (const user of users) {
    if (shouldSkipSyncUser(user)) {
      report.skipped += 1;
      continue;
    }

    const lookup = resolveFaceitLookup(user);
    if (!lookup) {
      report.skipped += 1;
      continue;
    }

    try {
      const profile = await fetchFaceitPlayer({ nickname: lookup, game: 'cs2' });
      Object.assign(user, {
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
      report.updated += 1;
    } catch (error) {
      report.failed.push({ id: user.id, name: user.name, lookup, message: error.message });
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  fs.writeFileSync(dbFilePath, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
  return report;
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    try {
      const { email, password } = await readJsonBody(req);
      const normalizedEmail = normalizeEmail(email);
      const db = readDb();
      const user = (db.users || []).find((item) => normalizeEmail(item.email) === normalizedEmail);

      if (!user) {
        sendJson(res, 401, { success: false, message: 'Пользователь не найден' });
        return;
      }

      const passwordMatches = user.passwordHash
        ? verifyPassword(password, user.passwordHash)
        : user.password === password;

      if (!passwordMatches) {
        sendJson(res, 401, { success: false, message: 'Неверный пароль' });
        return;
      }

      if (user.password && !user.passwordHash) {
        user.passwordHash = hashPassword(user.password);
        delete user.password;
        writeDb(db);
      }

      sendJson(res, 200, { success: true, user: sanitizeUser(user) });
    } catch (error) {
      sendJson(res, 500, { success: false, message: error.message || 'Ошибка авторизации' });
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/register') {
    try {
      const { name, email, password } = await readJsonBody(req);
      const normalizedEmail = normalizeEmail(email);

      if (!name || !normalizedEmail || !password) {
        sendJson(res, 400, { success: false, message: 'Заполните имя, email и пароль' });
        return;
      }

      if (String(password).length < 6) {
        sendJson(res, 400, { success: false, message: 'Пароль должен содержать не менее 6 символов' });
        return;
      }

      const db = readDb();
      const users = Array.isArray(db.users) ? db.users : [];

      if (users.some((item) => normalizeEmail(item.email) === normalizedEmail)) {
        sendJson(res, 409, { success: false, message: 'Этот email уже занят' });
        return;
      }

      const newUser = {
        id: createUserId(),
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        team: '',
        elo: 'ELO не подтверждён',
        role: '',
        avatar: '/strogo.jpg',
        faceitUrl: '',
        faceitVerified: false,
      };

      users.push(newUser);
      db.users = users;
      writeDb(db);

      sendJson(res, 201, { success: true, user: sanitizeUser(newUser) });
    } catch (error) {
      sendJson(res, 500, { success: false, message: error.message || 'Ошибка регистрации' });
    }
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/auth/user') {
    try {
      const id = url.searchParams.get('id');
      const db = readDb();
      const user = (db.users || []).find((item) => String(item.id) === String(id));

      if (!user) {
        sendJson(res, 404, { success: false, message: 'Пользователь не найден' });
        return;
      }

      sendJson(res, 200, { success: true, user: sanitizeUser(user) });
    } catch (error) {
      sendJson(res, 500, { success: false, message: error.message || 'Ошибка проверки сессии' });
    }
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/faceit/player') {
    try {
      const nickname = url.searchParams.get('nickname') || '';
      const game = url.searchParams.get('game') || 'cs2';
      const profile = await fetchFaceitPlayer({ nickname, game });
      sendJson(res, 200, { success: true, profile });
    } catch (error) {
      sendJson(res, error.status || 500, {
        success: false,
        message: error.message || 'Не удалось получить FACEIT профиль',
      });
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/faceit/sync-db') {
    try {
      const report = await syncFaceitDb();
      sendJson(res, 200, { success: true, report });
    } catch (error) {
      sendJson(res, error.status || 500, {
        success: false,
        message: error.message || 'Не удалось синхронизировать FACEIT данные',
      });
    }
    return;
  }

  sendJson(res, 404, { success: false, message: 'Route not found' });
});

server.listen(PORT, () => {
  console.log(`FACEIT backend running on http://localhost:${PORT}`);
});
