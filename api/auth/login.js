import fs from 'node:fs';
import path from 'node:path';
import { sanitizeUser, verifyPassword } from '../../server/authUtils.js';

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();
const readDb = () => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'db.json'), 'utf8'));

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, message: 'Method not allowed' });
    return;
  }

  try {
    const { email, password } = req.body || {};
    const db = readDb();
    const user = (db.users || []).find((item) => normalizeEmail(item.email) === normalizeEmail(email));

    if (!user) {
      res.status(401).json({ success: false, message: 'Пользователь не найден' });
      return;
    }

    const passwordMatches = user.passwordHash
      ? verifyPassword(password, user.passwordHash)
      : user.password === password;

    if (!passwordMatches) {
      res.status(401).json({ success: false, message: 'Неверный пароль' });
      return;
    }

    res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Ошибка авторизации' });
  }
}
