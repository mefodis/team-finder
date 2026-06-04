

export const FACEIT_NICKNAME_ALIASES = {
  donk: 'donk666',
};

export const resolveFaceitLookup = (player = {}) => {
  const rawName = String(player.name || '').trim();
  const rawFaceit = String(player.faceitNickname || player.faceitUrl || rawName).trim();
  const keyCandidates = [rawName, rawFaceit]
    .filter(Boolean)
    .map((value) => value.toLowerCase());

  for (const key of keyCandidates) {
    if (FACEIT_NICKNAME_ALIASES[key]) return FACEIT_NICKNAME_ALIASES[key];
  }

  return rawFaceit || rawName;
};
