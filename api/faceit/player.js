import { fetchFaceitPlayer } from '../../server/faceitClient.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ success: false, message: 'Method not allowed' });
    return;
  }

  try {
    const { nickname = '', game = 'cs2' } = req.query;
    const profile = await fetchFaceitPlayer({ nickname, game });
    res.status(200).json({ success: true, profile });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Не удалось получить FACEIT профиль',
    });
  }
}
