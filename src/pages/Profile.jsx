import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ApplicationsList from '../components/ApplicationsList';
import CaptainPanel from '../components/CaptainPanel';
import FaceitBadge from '../components/FaceitBadge';
import NotificationsBlock from '../components/NotificationsBlock';
import { importFaceitProfile, isFaceitVerified, getFaceitEloLabel } from '../utils/faceit';
import '../styles/Profile.css';

const API_URL = 'http://localhost:5000';

export default function Profile() {
  const { user, updateProfile, acceptApplication, rejectApplication, cancelApplication, leaveTeam } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [myTeam, setMyTeam] = useState(null);
  const [isCaptain, setIsCaptain] = useState(false);
  const [loading, setLoading] = useState(true);
  const [captainPanelKey, setCaptainPanelKey] = useState(0);
  const [myInvites, setMyInvites] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [faceitMessage, setFaceitMessage] = useState('');
  const [faceitLoading, setFaceitLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    role: user?.role || '',
    avatar: user?.avatar || '/strogo.jpg',
    faceitUrl: user?.faceitUrl || '',
    faceitVerified: Boolean(user?.faceitVerified),
    faceitNickname: user?.faceitNickname || '',
    faceitElo: user?.faceitElo || '',
    faceitLevel: user?.faceitLevel || '',
    faceitAdr: user?.faceitAdr || '',
    faceitKd: user?.faceitKd || '',
    faceitWinRate: user?.faceitWinRate || '',
    faceitMatches: user?.faceitMatches || '',
    elo: user?.elo || 'ELO не подтверждён',
  });

  useEffect(() => {
    setFormData({
      name: user?.name || '',
      role: user?.role || '',
      avatar: user?.avatar || '/strogo.jpg',
      faceitUrl: user?.faceitUrl || '',
      faceitVerified: Boolean(user?.faceitVerified),
      faceitNickname: user?.faceitNickname || '',
      faceitElo: user?.faceitElo || '',
      faceitLevel: user?.faceitLevel || '',
      faceitAdr: user?.faceitAdr || '',
      faceitKd: user?.faceitKd || '',
      faceitWinRate: user?.faceitWinRate || '',
      faceitMatches: user?.faceitMatches || '',
      elo: user?.elo || 'ELO не подтверждён',
    });
  }, [user]);

  useEffect(() => {
    if (!user) { setLoading(false); return; }

    const loadData = async () => {
      try {
        const teamsRes = await fetch(`${API_URL}/teams`);
        const allTeams = await teamsRes.json();
        const captainTeam = allTeams.find(t => t.captainId === user.id);

        if (captainTeam) {
          setMyTeam(captainTeam);
          setIsCaptain(true);
        } else if (user.team) {
          const teamRes = await fetch(`${API_URL}/teams/${user.team}`);
          if (teamRes.ok) setMyTeam(await teamRes.json());
          setIsCaptain(false);
        } else {
          setMyTeam(null);
          setIsCaptain(false);
        }

        if (!user.team && !captainTeam) {
          const appsRes = await fetch(`${API_URL}/applications?userId=${user.id}`);
          if (appsRes.ok) {
            const allApps = await appsRes.json();
            const apps = allApps.filter(a => a.status === 'pending');

            const appsWithTeam = await Promise.all(
              apps.map(async (app) => {
                try {
                  const teamData = await fetch(`${API_URL}/teams/${app.teamId}`).then(r => r.json());
                  return { ...app, teamName: teamData.name };
                } catch {
                  return { ...app, teamName: 'Неизвестная команда' };
                }
              })
            );

            setMyInvites(appsWithTeam.filter(a => a.type === 'invite'));
            setMyApplications(appsWithTeam.filter(a => a.type === 'apply' || !a.type));
          }
        }
      } catch (err) {
        console.error('Ошибка загрузки профиля:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImportFaceit = async () => {
    setFaceitLoading(true);
    setFaceitMessage('Ищу профиль...');

    const result = await importFaceitProfile(formData.faceitUrl || formData.name);

    if (!result.success) {
      setFaceitLoading(false);
      setFaceitMessage(result.message);
      return;
    }

    const faceitPayload = {
      ...result.profile,
      elo: result.profile.faceitElo ? String(result.profile.faceitElo) : 'ELO не подтверждён',
    };

    setFormData(prev => ({ ...prev, ...faceitPayload }));

    const saveResult = await updateProfile(faceitPayload);
    setFaceitLoading(false);

    if (!saveResult.success) {
      setFaceitMessage('Профиль найден, но данные не удалось сохранить автоматически. Нажмите «Сохранить» вручную.');
      return;
    }

    setFaceitMessage(`Профиль подключён и сохранён: ${result.profile.faceitNickname || 'игрок'} • ELO ${result.profile.faceitElo || '—'}`);
  };

  const handleSave = async () => {
    const payload = {
      ...formData,
      elo: formData.faceitVerified ? String(formData.faceitElo) : 'ELO не подтверждён',
    };

    const result = await updateProfile(payload);
    if (result.success) {
      setIsEditing(false);
      setFaceitMessage('');
    } else {
      alert('Не удалось сохранить профиль. Попробуйте ещё раз.');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFaceitMessage('');
    setFormData({
      name: user?.name || '',
      role: user?.role || '',
      avatar: user?.avatar || '/strogo.jpg',
      faceitUrl: user?.faceitUrl || '',
      faceitVerified: Boolean(user?.faceitVerified),
      faceitNickname: user?.faceitNickname || '',
      faceitElo: user?.faceitElo || '',
      faceitLevel: user?.faceitLevel || '',
      faceitAdr: user?.faceitAdr || '',
      faceitKd: user?.faceitKd || '',
      faceitWinRate: user?.faceitWinRate || '',
      faceitMatches: user?.faceitMatches || '',
      elo: user?.elo || 'ELO не подтверждён',
    });
  };

  const handleAcceptInvite = async (invite) => {
    const res = await acceptApplication(invite.id, user.id, invite.teamId);
    if (res.success) {
      setMyInvites(prev => prev.filter(i => i.id !== invite.id));
      window.location.reload();
    }
  };

  const handleDeclineInvite = async (inviteId) => {
    const res = await rejectApplication(inviteId);
    if (res.success) setMyInvites(prev => prev.filter(i => i.id !== inviteId));
  };

  const handleCancelApplication = async (appId) => {
    const res = await cancelApplication(appId);
    if (res.success) setMyApplications(prev => prev.filter(a => a.id !== appId));
  };

  if (loading) {
    return (
      <div className="pageContainer">
        <div className="profile-card">
          <div className="profile-loading">Загрузка...</div>
        </div>
      </div>
    );
  }

  const verified = isFaceitVerified(user);

  return (
    <div className="pageContainer">
      <div className="profile-card">
        <div className="profile-hero">
          <div className="profile-hero-main">
            <div className="profile-avatar-big">
              <img src={formData.avatar} alt="Avatar" />
            </div>

            <div className="profile-hero-info">
              <div className="profile-name-line">
                <h1 className="profile-title">{user?.name}</h1>
                <FaceitBadge verified={verified} />
              </div>
              <span className="profile-email">{user?.email}</span>

              {myTeam && (
                <div className="profile-team-actions">
                  <Link to={`/teams/${myTeam.id}`} className="profile-team">
                    Команда: {myTeam.name} {isCaptain && '(Капитан)'}
                  </Link>
                  <button
                    className="profile-leave-button"
                    onClick={async () => {
                      if (!window.confirm('Покинуть команду?')) return;
                      const res = await leaveTeam();
                      if (res.success) window.location.reload();
                      else alert(res.message);
                    }}
                  >
                    Покинуть команду
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="profile-hero-stats">
            <div>
              <span>ELO</span>
              <strong>{getFaceitEloLabel(user)}</strong>
            </div>
            <div>
              <span>Level</span>
              <strong>{verified ? user.faceitLevel : '—'}</strong>
            </div>
            <div>
              <span>ADR</span>
              <strong>{verified ? user.faceitAdr : '—'}</strong>
            </div>
          </div>
        </div>

        <NotificationsBlock />

        {myInvites.length > 0 && (
          <div className="invite-section">
            <h3 className="invite-title">Входящие приглашения</h3>
            {myInvites.map(invite => (
              <div key={invite.id} className="invite-card">
                <div className="invite-info">
                  <span className="invite-team-name">{invite.teamName}</span>
                  <span className="invite-text">приглашает вас в команду</span>
                </div>
                <div className="invite-actions">
                  <button className="btn-invite accept" onClick={() => handleAcceptInvite(invite)}>Принять</button>
                  <button className="btn-invite decline" onClick={() => handleDeclineInvite(invite.id)}>Отклонить</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {myApplications.length > 0 && (
          <div className="my-applications-section">
            <h3 className="my-applications-title">Мои заявки</h3>
            {myApplications.map(app => (
              <div key={app.id} className="my-application-card">
                <div className="my-application-info">
                  <span className="my-application-team">{app.teamName}</span>
                  <span className="my-application-status pending">Ожидает рассмотрения</span>
                </div>
                <button className="btn-cancel-app" onClick={() => handleCancelApplication(app.id)}>Отменить</button>
              </div>
            ))}
          </div>
        )}

        <div className="profile-grid">
          <div className="profile-section-card">
            <h2>Основная информация</h2>

            <div className="profile-row">
              <span className="profile-row-label">Имя:</span>
              {isEditing ? (
                <input name="name" value={formData.name} onChange={handleChange} className="profile-row-input" />
              ) : (
                <span className="profile-row-value">{user?.name}</span>
              )}
            </div>

            <div className="profile-row">
              <span className="profile-row-label">ELO:</span>
              <span className="profile-row-value">{getFaceitEloLabel(isEditing ? formData : user)}</span>
            </div>

            <div className="profile-row">
              <span className="profile-row-label">Роль:</span>
              {isEditing ? (
                <select name="role" value={formData.role} onChange={handleChange} className="profile-row-input">
                  <option value="">Не указана</option>
                  <option value="Рифлер">Рифлер</option>
                  <option value="Снайпер">Снайпер</option>
                  <option value="Поддержка">Поддержка</option>
                  <option value="Капитан">Капитан</option>
                  <option value="Инсайдер">Инсайдер</option>
                </select>
              ) : (
                <span className="profile-row-value">{user?.role || 'Не указана'}</span>
              )}
            </div>
          </div>

          <div className="profile-section-card profile-faceit-card">
            <div className="profile-section-title-row">
              <h2>ELO-профиль</h2>
              <FaceitBadge verified={isEditing ? formData.faceitVerified : verified} compact />
            </div>

            {isEditing ? (
              <>
                <label className="profile-faceit-label">Ссылка или ник FACEIT</label>
                <div className="profile-faceit-form">
                  <input
                    name="faceitUrl"
                    value={formData.faceitUrl}
                    onChange={handleChange}
                    placeholder="https://www.faceit.com/en/players/nickname"
                    className="profile-row-input"
                  />
                  <button
                    type="button"
                    onClick={handleImportFaceit}
                    className="profile-faceit-import-btn"
                    disabled={faceitLoading}
                  >
                    {faceitLoading ? 'Ищу...' : 'Подтянуть'}
                  </button>
                </div>
                {faceitMessage && <p className="profile-faceit-message">{faceitMessage}</p>}
              </>
            ) : verified ? (
              <a href={user.faceitUrl} target="_blank" rel="noreferrer" className="profile-faceit-link">
                {user.faceitNickname || user.name} на FACEIT →
              </a>
            ) : (
              <p className="profile-faceit-empty">Добавьте ссылку на игровой профиль в редактировании, чтобы ELO и статистика подтягивались автоматически.</p>
            )}

            <div className="profile-faceit-stats">
              <div><span>Level</span><strong>{(isEditing ? formData.faceitLevel : user.faceitLevel) || '—'}</strong></div>
              <div><span>K/D</span><strong>{(isEditing ? formData.faceitKd : user.faceitKd) || '—'}</strong></div>
              <div><span>Winrate</span><strong>{(isEditing ? formData.faceitWinRate : user.faceitWinRate) ? `${isEditing ? formData.faceitWinRate : user.faceitWinRate}%` : '—'}</strong></div>
              <div><span>Матчи</span><strong>{(isEditing ? formData.faceitMatches : user.faceitMatches) || '—'}</strong></div>
            </div>
          </div>
        </div>

        {isCaptain && myTeam?.id && (
          <ApplicationsList teamId={myTeam.id} onAccept={() => setCaptainPanelKey(k => k + 1)} />
        )}

        <CaptainPanel key={captainPanelKey} />

        {isEditing ? (
          <div className="profile-buttons">
            <button onClick={handleSave} className="profile-save-button">Сохранить</button>
            <button onClick={handleCancel} className="profile-cancel-button">Отмена</button>
          </div>
        ) : (
          <div className="profile-action-stack">
            <button onClick={() => setIsEditing(true)} className="profile-edit-button">Редактировать профиль</button>
            {!user?.team && !isCaptain && (
              <button onClick={() => navigate('/create-team')} className="profile-create-team-button">🏆 Создать команду</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
