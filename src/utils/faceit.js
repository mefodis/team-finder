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

export const importFaceitProfile = async (value) => {
  const nickname = normalizeFaceitNickname(value);

  if (!nickname) {
    return {
      success: false,
      message: 'Вставьте ссылку на FACEIT или ник игрока.',
    };
  }

  try {
    const response = await fetch(`/api/faceit/player?nickname=${encodeURIComponent(nickname)}&game=cs2`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      return {
        success: false,
        message: data.message || 'FACEIT профиль не найден.',
      };
    }

    return {
      success: true,
      profile: data.profile,
    };
  } catch {
    return {
      success: false,
      message: 'FACEIT backend недоступен. Запустите npm run faceit:server и проверьте .env.',
    };
  }
};

export const isFaceitVerified = (player) => Boolean(player?.faceitVerified && player?.faceitUrl);

export const getFaceitEloLabel = (player) => {
  if (!isFaceitVerified(player)) return 'ELO не подтверждён';
  return player.faceitElo || player.elo || 'Не указано';
};
