import fs from 'node:fs';
import path from 'node:path';
import { sanitizeUser } from '../../server/authUtils.js';

const readDb = () => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'db.json'), 'utf8'));

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ success: false, message: 'Method not allowed' });
    return;
  }

  try {
    const { id } = req.query;
    const db = readDb();
    const user = (db.users || []).find((item) => String(item.id) === String(id));

    if (!user) {
      res.status(404).json({ success: false, message: 'Пользователь не найден' });
      return;
    }

    res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Ошибка проверки сессии' });
  }
}
