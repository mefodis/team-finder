const FACEIT_API_BASE = 'https://open.faceit.com/data/v4';
const DEFAULT_GAME = 'cs2';

const normalizeNumber = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const normalized = Number(String(value).replace('%', '').replace(',', '.'));
  return Number.isFinite(normalized) ? normalized : '';
};

const pickLifetimeValue = (lifetime = {}, keys = []) => {
  for (const key of keys) {
    if (lifetime[key] !== undefined && lifetime[key] !== null && lifetime[key] !== '') {
      return lifetime[key];
    }
  }
  return '';
};

const getGameStats = (player = {}, game = DEFAULT_GAME) => {
  const games = player.games || {};
  return games[game] || games.cs2 || games.csgo || {};
};

const requestFaceit = async (path, apiKey) => {
  const response = await fetch(`${FACEIT_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const message = data?.message || data?.errors?.[0]?.message || `FACEIT API error ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const normalizeFaceitNickname = (value = '') => {
  const trimmed = String(value).trim();
  if (!trimmed) return '';

  const withoutQuery = trimmed.split('?')[0].replace(/\/$/, '');
  const parts = withoutQuery.split('/').filter(Boolean);
  const playersIndex = parts.findIndex(part => part.toLowerCase() === 'players');

  if (playersIndex !== -1 && parts[playersIndex + 1]) {
    return decodeURIComponent(parts[playersIndex + 1]);
  }

  return trimmed
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/^faceit\.com\/[^/]+\/players\//i, '')
    .replace(/^faceit\.com\/players\//i, '')
    .replace(/\/$/, '');
};

export const buildFaceitUrl = (nickname = '') => {
  const normalized = normalizeFaceitNickname(nickname);
  return normalized ? `https://www.faceit.com/en/players/${encodeURIComponent(normalized)}` : '';
};

export const fetchFaceitPlayer = async ({ nickname, game = DEFAULT_GAME, apiKey = process.env.FACEIT_API_KEY }) => {
  const normalizedNickname = normalizeFaceitNickname(nickname);

  if (!apiKey) {
    const error = new Error('FACEIT_API_KEY не указан в .env');
    error.status = 500;
    throw error;
  }

  if (!normalizedNickname) {
    const error = new Error('Передайте FACEIT ссылку или ник игрока');
    error.status = 400;
    throw error;
  }

  const player = await requestFaceit(`/players?nickname=${encodeURIComponent(normalizedNickname)}&game=${encodeURIComponent(game)}`, apiKey);
  const gameStats = getGameStats(player, game);

  let lifetime = {};
  try {
    const stats = await requestFaceit(`/players/${encodeURIComponent(player.player_id)}/stats/${encodeURIComponent(game)}`, apiKey);
    lifetime = stats?.lifetime || {};
  } catch (error) {

    lifetime = {};
  }

  const matches = normalizeNumber(pickLifetimeValue(lifetime, ['Matches', 'Matches Played']));
  const winRate = normalizeNumber(pickLifetimeValue(lifetime, ['Win Rate %', 'Winrate', 'Win Rate']));
  const kd = normalizeNumber(pickLifetimeValue(lifetime, ['Average K/D Ratio', 'K/D Ratio', 'K/D']));
  const adr = normalizeNumber(pickLifetimeValue(lifetime, ['ADR', 'Average Damage', 'Average Damage per Round']));

  return {
    faceitUrl: buildFaceitUrl(player.nickname || normalizedNickname),
    faceitVerified: true,
    faceitPlayerId: player.player_id,
    faceitNickname: player.nickname || normalizedNickname,
    faceitAvatar: player.avatar || '',
    avatar: player.avatar || '',
    faceitCountry: player.country || '',
    faceitLevel: gameStats.skill_level || '',
    faceitElo: gameStats.faceit_elo || '',
    faceitAdr: adr,
    faceitKd: kd,
    faceitWinRate: winRate,
    faceitMatches: matches,
    elo: gameStats.faceit_elo ? String(gameStats.faceit_elo) : 'ELO не подтверждён',
  };
};
