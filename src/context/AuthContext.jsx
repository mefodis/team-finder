import { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext(null);
const API_URL = 'http://localhost:5000';
const AUTH_URL = import.meta.env.VITE_AUTH_API_URL || '';

const stripSensitiveUserFields = (user) => {
  if (!user) return user;
  const { password, passwordHash, ...safeUser } = user;
  return safeUser;
};

const authRequest = async (path, options = {}) => {
  const response = await fetch(`${AUTH_URL}/api/auth${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('currentUser');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      if (user?.id) {
        const { response, data } = await authRequest(`/user?id=${encodeURIComponent(user.id)}`);

        if (!response.ok || !data.success) {
          localStorage.removeItem('currentUser');
          setUser(null);
        } else {
          setUser(data.user);
          localStorage.setItem('currentUser', JSON.stringify(data.user));
        }
      }
      setLoading(false);
    };
    checkSession();
  }, []);

  const register = async (name, email, password) => {
    const { response, data } = await authRequest('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });

    if (response.ok && data.success) {
      setUser(data.user);
      localStorage.setItem('currentUser', JSON.stringify(data.user));
      return { success: true };
    }

    alert(data.message || 'Ошибка при регистрации');
    return { success: false, message: data.message || 'Ошибка при регистрации' };
  };

  const login = async (email, password) => {
    const { response, data } = await authRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.ok && data.success) {
      setUser(data.user);
      localStorage.setItem('currentUser', JSON.stringify(data.user));
      return { success: true };
    }

    alert(data.message || 'Неверный email или пароль');
    return { success: false, message: data.message || 'Неверный email или пароль' };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
  };

  const updateProfile = async (updatedData) => {
    const res = await fetch(`${API_URL}/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData)
    });

    if (res.ok) {
      const updatedUser = stripSensitiveUserFields(await res.json());
      setUser(updatedUser);
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));
      return { success: true };
    }
    return { success: false };
  };

  const applyToTeam = async (teamId) => {
    if (!user || user.team) return { success: false, message: 'Вы уже в команде' };

    const checkRes = await fetch(`${API_URL}/applications?userId=${user.id}&teamId=${teamId}`);
    const existing = await checkRes.json();
    if (existing.length > 0) {
      return { success: false, message: 'Заявка уже отправлена' };
    }

    const newApplication = {
      userId: user.id,
      teamId,
      status: 'pending',
      type: 'apply',
      createdAt: new Date().toISOString()
    };

    const res = await fetch(`${API_URL}/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApplication)
    });

    if (res.ok) {
      alert('Заявка отправлена!');
      return { success: true };
    }
    alert('Ошибка при отправке заявки');
    return { success: false };
  };

  const cancelApplication = async (applicationId) => {
    const res = await fetch(`${API_URL}/applications/${applicationId}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      alert('Заявка отменена');
      return { success: true };
    }
    return { success: false };
  };

  const invitePlayer = async (playerId, teamId) => {
    if (!user) return { success: false, message: 'Не авторизован' };

    const playerRes = await fetch(`${API_URL}/users/${playerId}`);
    const playerData = await playerRes.json();
    if (playerData.team) return { success: false, message: 'Игрок уже в команде' };

    const checkRes = await fetch(`${API_URL}/applications?userId=${playerId}&teamId=${teamId}`);
    const existing = await checkRes.json();
    if (existing.length > 0) return { success: false, message: 'Приглашение уже отправлено' };

    const newApplication = {
      userId: playerId,
      teamId,
      status: 'pending',
      type: 'invite',
      createdAt: new Date().toISOString()
    };

    const res = await fetch(`${API_URL}/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApplication)
    });

    if (res.ok) {
      alert('Приглашение отправлено!');
      return { success: true };
    }
    alert('Ошибка при отправке приглашения');
    return { success: false };
  };

  const getTeamApplications = async (teamId) => {
    const res = await fetch(`${API_URL}/applications?teamId=${teamId}&status=pending`);
    if (res.ok) {
      return await res.json();
    }
    return [];
  };

  const acceptApplication = async (applicationId, userId, teamId) => {
    const userRes = await fetch(`${API_URL}/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team: teamId })
    });

    const appRes = await fetch(`${API_URL}/applications/${applicationId}`, {
      method: 'DELETE'
    });

    if (userRes.ok && appRes.ok) {
      alert('Игрок принят в команду!');
      if (user && user.id === userId) {
        setUser({ ...user, team: teamId });
        localStorage.setItem('currentUser', JSON.stringify({ ...user, team: teamId }));
      }
      return { success: true };
    }
    alert('Ошибка при принятии заявки');
    return { success: false };
  };

  const rejectApplication = async (applicationId) => {
    const res = await fetch(`${API_URL}/applications/${applicationId}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      alert('Заявка отклонена');
      return { success: true };
    }
    return { success: false };
  };

  const createTeam = async ({ name, coach, maxMembers, avatarColor, avatarUrl }) => {
    if (!user) return { success: false, message: 'Не авторизован' };
    if (user.team) return { success: false, message: 'Вы уже в команде' };

    const checkRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
    const existing = await checkRes.json();
    if (existing.length > 0) return { success: false, message: 'Вы уже капитан другой команды' };

    const newTeam = {
      name,
      coach: coach || '',
      maxMembers: maxMembers || 10,
      members: 1,
      rating: 0,
      captainId: user.id,
      avatarColor: avatarColor || '#9C9BFF',
      avatarUrl: avatarUrl || null,
      avatar: null,
    };

    const teamRes = await fetch(`${API_URL}/teams`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTeam),
    });

    if (!teamRes.ok) return { success: false, message: 'Ошибка при создании команды' };

    const createdTeam = await teamRes.json();

    const userRes = await fetch(`${API_URL}/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team: createdTeam.id }),
    });

    if (!userRes.ok) return { success: false, message: 'Команда создана, но не удалось обновить профиль' };

    const updatedUser = { ...user, team: createdTeam.id };
    setUser(updatedUser);
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));

    return { success: true, team: createdTeam };
  };

  const leaveTeam = async () => {
    if (!user) return { success: false, message: 'Не авторизован' };

    const capRes = await fetch(`${API_URL}/teams?captainId=${user.id}`);
    const capTeams = await capRes.json();
    const isCaptain = capTeams.length > 0;

    if (isCaptain) {
      const team = capTeams[0];

      const membersRes = await fetch(`${API_URL}/users`);
      const allUsers = await membersRes.json();
      const members = allUsers.filter(u => u.team === team.id || u.team == team.id);
      const others = members.filter(m => m.id !== user.id);

      if (others.length > 0) {
        return {
          success: false,
          message: 'Вы капитан команды. Сначала исключите всех игроков или передайте капитанство.',
        };
      }

      await fetch(`${API_URL}/teams/${team.id}`, { method: 'DELETE' });
    }

    const res = await fetch(`${API_URL}/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team: '' }),
    });

    if (!res.ok) return { success: false, message: 'Ошибка при выходе из команды' };

    const updatedUser = { ...user, team: '' };
    setUser(updatedUser);
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
    return { success: true };
  };

  return (
    <AuthContext.Provider value={{
      user,
      register,
      login,
      logout,
      updateProfile,
      loading,
      applyToTeam,
      cancelApplication,
      invitePlayer,
      getTeamApplications,
      acceptApplication,
      rejectApplication,
      createTeam,
      leaveTeam
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
