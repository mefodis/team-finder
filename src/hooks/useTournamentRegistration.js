import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = 'http://localhost:5000';
const MIN_PLAYERS = 5;

export function useTournamentRegistration(tournament, onUpdate) {
  const { user } = useAuth();

  const [captainTeam, setCaptainTeam]   = useState(null);
  const [membersCount, setMembersCount] = useState(0);
  const [loading, setLoading]           = useState(true);
  const [acting, setActing]             = useState(false);

  const [tournamentState, setTournamentState] = useState(tournament);

  useEffect(() => {
    setTournamentState(tournament);
  }, [tournament?.id]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const teamsRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
        const teams = await teamsRes.json();

        if (cancelled) return;

        if (teams.length === 0) {
          setCaptainTeam(null);
          setMembersCount(0);
          setLoading(false);
          return;
        }

        const team = teams[0];
        setCaptainTeam(team);

        const usersRes = await fetch(`${API_URL}/users`);
        const allUsers = await usersRes.json();
        const members = allUsers.filter(u => u.team === team.id || u.team == team.id);

        if (!cancelled) {
          setMembersCount(members.length);
        }
      } catch {
        if (!cancelled) {
          setCaptainTeam(null);
          setMembersCount(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [user]);

  const registeredIds = tournamentState?.registeredTeamIds || [];
  const isRegistered  = captainTeam ? registeredIds.includes(captainTeam.id) : false;

  let blockReason = null;
  if (!captainTeam)                              blockReason = 'not-captain';
  else if (tournamentState?.status !== 'registration') blockReason = 'not-open';
  else if (isRegistered)                         blockReason = null;
  else if (membersCount < MIN_PLAYERS)           blockReason = 'need-players';
  else if (registeredIds.length >= (tournamentState?.maxTeams || Infinity)) blockReason = 'full';

  const canRegister = !blockReason && !isRegistered;

  const register = useCallback(async () => {
    if (!captainTeam || !tournamentState) return { success: false };
    setActing(true);
    try {
      const newIds = [...registeredIds, captainTeam.id];
      const res = await fetch(`${API_URL}/tournaments/${tournamentState.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registeredTeamIds: newIds }),
      });
      if (!res.ok) throw new Error();
      setTournamentState(prev => ({ ...prev, registeredTeamIds: newIds }));
      onUpdate?.(newIds);
      return { success: true };
    } catch {
      return { success: false };
    } finally {
      setActing(false);
    }
  }, [captainTeam, tournamentState, registeredIds, onUpdate]);

  const unregister = useCallback(async () => {
    if (!captainTeam || !tournamentState) return { success: false };
    setActing(true);
    try {
      const newIds = registeredIds.filter(id => id !== captainTeam.id);
      const res = await fetch(`${API_URL}/tournaments/${tournamentState.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registeredTeamIds: newIds }),
      });
      if (!res.ok) throw new Error();
      setTournamentState(prev => ({ ...prev, registeredTeamIds: newIds }));
      onUpdate?.(newIds);
      return { success: true };
    } catch {
      return { success: false };
    } finally {
      setActing(false);
    }
  }, [captainTeam, tournamentState, registeredIds, onUpdate]);

  return {
    captainTeam,
    membersCount,
    isRegistered,
    canRegister,
    blockReason,
    loading,
    acting,
    register,
    unregister,
    minPlayers: MIN_PLAYERS,
  };
}
