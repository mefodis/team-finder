export const getTeamMembersCount = (teamId, allUsers) => {
  if (!allUsers || !teamId) return 0;
  return allUsers.filter(u => u.team == teamId).length;
};

export const getTeamMemberIds = (teamId, allUsers) => {
  if (!allUsers || !teamId) return [];
  return allUsers.filter(u => u.team == teamId).map(u => u.id);
};
