import fs from 'node:fs';
import path from 'node:path';
import { createUserId, hashPassword, sanitizeUser } from '../../server/authUtils.js';

const dbPath = () => path.resolve(process.cwd(), 'db.json');
const readDb = () => JSON.parse(fs.readFileSync(dbPath(), 'utf8'));
const writeDb = (db) => fs.writeFileSync(dbPath(), `${JSON.stringify(db, null, 2)}\n`, 'utf8');
const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, message: 'Method not allowed' });
    return;
  }

  try {
    const { name, email, password } = req.body || {};
    const normalizedEmail = normalizeEmail(email);

    if (!name || !normalizedEmail || !password) {
      res.status(400).json({ success: false, message: 'Заполните имя, email и пароль' });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({ success: false, message: 'Пароль должен содержать не менее 6 символов' });
      return;
    }

    const db = readDb();
    const users = Array.isArray(db.users) ? db.users : [];

    if (users.some((item) => normalizeEmail(item.email) === normalizedEmail)) {
      res.status(409).json({ success: false, message: 'Этот email уже занят' });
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

    res.status(201).json({ success: true, user: sanitizeUser(newUser) });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Регистрация на хостинге с db.json может быть недоступна без внешней базы данных.',
      details: error.message,
    });
  }
}
