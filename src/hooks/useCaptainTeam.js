import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = 'http://localhost:5000';

const ROLES = ['Рифлер', 'Снайпер', 'Поддержка', 'Капитан', 'Инсайдер'];

export function useCaptainTeam() {
  const { user, updateProfile } = useAuth();

  const [captainTeam, setCaptainTeam] = useState(null);
  const [members, setMembers]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [acting, setActing]           = useState(null);

  const loadTeam = useCallback(async () => {
    if (!user) { setLoading(false); return; }

    try {
      const teamsRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
      const teams    = await teamsRes.json();

      if (teams.length === 0) {
        setCaptainTeam(null);
        setMembers([]);
        setLoading(false);
        return;
      }

      const team = teams[0];
      setCaptainTeam(team);

      const usersRes = await fetch(`${API_URL}/users`);
      const allUsers = await usersRes.json();
      const allMembers = allUsers.filter(u => u.team === team.id || u.team == team.id);

      setMembers(allMembers.filter(m => m.id !== user.id));
    } catch {
      setCaptainTeam(null);
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { loadTeam(); }, [loadTeam]);

  const updateMemberRole = useCallback(async (playerId, newRole) => {
    setActing(playerId);
    try {
      const res = await fetch(`${API_URL}/users/${playerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) throw new Error();
      setMembers(prev =>
        prev.map(m => m.id === playerId ? { ...m, role: newRole } : m)
      );
      return { success: true };
    } catch {
      return { success: false };
    } finally {
      setActing(null);
    }
  }, []);

  const transferCaptainRole = useCallback(async (player) => {
    if (!user || !captainTeam) return { success: false, message: 'Команда не найдена' };

    setActing(player.id);
    try {
      const teamRes = await fetch(`${API_URL}/teams/${captainTeam.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ captainId: player.id }),
      });
      if (!teamRes.ok) throw new Error('Не удалось обновить капитана команды');

      const newCaptainRes = await fetch(`${API_URL}/users/${player.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'Капитан' }),
      });
      if (!newCaptainRes.ok) throw new Error('Не удалось назначить роль новому капитану');

      await updateProfile({ role: user.role === 'Капитан' ? '' : user.role });

      await fetch(`${API_URL}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: player.id,
          type: 'captain_transfer',
          teamName: captainTeam.name,
          teamId: captainTeam.id,
          read: false,
          createdAt: new Date().toISOString(),
        }),
      });

      setCaptainTeam(null);
      setMembers([]);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message };
    } finally {
      setActing(null);
    }
  }, [captainTeam, updateProfile, user]);

  const kickPlayer = useCallback(async (player) => {
    if (!captainTeam) return { success: false };
    setActing(player.id);
    try {

      const kickRes = await fetch(`${API_URL}/users/${player.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team: '' }),
      });
      if (!kickRes.ok) throw new Error('Не удалось кикнуть игрока');

      await fetch(`${API_URL}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: player.id,
          type: 'kicked',
          teamName: captainTeam.name,
          teamId: captainTeam.id,
          read: false,
          createdAt: new Date().toISOString(),
        }),
      });

      setMembers(prev => prev.filter(m => m.id !== player.id));
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message };
    } finally {
      setActing(null);
    }
  }, [captainTeam]);

  return {
    captainTeam,
    members,
    loading,
    acting,
    roles: ROLES,
    updateMemberRole,
    transferCaptainRole,
    kickPlayer,
    reload: loadTeam,
  };
}
