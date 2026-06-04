import { useState } from 'react';
import '../styles/RosterManager.css';

const API_URL = 'http://localhost:5000';

export default function RosterManager({ users, teams, onUpdate }) {
  const [selectedTeamId, setSelectedTeamId] = useState('');

  const [moveTarget, setMoveTarget] = useState({});

  const [addUserId, setAddUserId] = useState('');
  const [processing, setProcessing] = useState(null);

  const selectedTeam = teams.find(t => t.id === selectedTeamId);
  const members = selectedTeamId
    ? users.filter(u => u.team === selectedTeamId)
    : [];

  const freePlayers = users.filter(u => !u.team);

  const handleRemove = async (userId) => {
    if (!confirm('Убрать игрока из команды?')) return;
    setProcessing(userId);
    await fetch(`${API_URL}/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team: '' }),
    });
    onUpdate();
    setProcessing(null);
  };

  const handleMove = async (userId) => {
    const targetId = moveTarget[userId];
    if (!targetId || targetId === selectedTeamId) return;
    setProcessing(userId);
    await fetch(`${API_URL}/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team: targetId }),
    });
    setMoveTarget(prev => { const next = { ...prev }; delete next[userId]; return next; });
    onUpdate();
    setProcessing(null);
  };

  const handleAdd = async () => {
    if (!addUserId || !selectedTeamId) return;
    setProcessing('add');
    await fetch(`${API_URL}/users/${addUserId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team: selectedTeamId }),
    });
    setAddUserId('');
    onUpdate();
    setProcessing(null);
  };

  const handleSetCaptain = async (userId) => {
    if (!selectedTeamId || !userId) return;
    setProcessing(`captain-${userId}`);
    await fetch(`${API_URL}/teams/${selectedTeamId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ captainId: userId }),
    });
    onUpdate();
    setProcessing(null);
  };

  return (
    <div className="roster-manager">

      <div className="roster-header">
        <select
          className="roster-team-select"
          value={selectedTeamId}
          onChange={e => { setSelectedTeamId(e.target.value); setAddUserId(''); }}
        >
          <option value="">— Выберите команду —</option>
          {teams.map(t => {
            const count = users.filter(u => u.team === t.id).length;
            return (
              <option key={t.id} value={t.id}>
                {t.name} ({count} / {t.maxMembers})
              </option>
            );
          })}
        </select>
      </div>

      {!selectedTeamId && (
        <div className="roster-placeholder">Выберите команду для управления составом</div>
      )}

      {selectedTeam && (
        <>
          <div className="roster-team-info">
            <h3>{selectedTeam.name}</h3>
            <span>Рейтинг: {selectedTeam.rating} · Тренер: {selectedTeam.coach || 'Не указан'}</span>
          </div>

          <div className="roster-add-section">
            <h4 className="roster-add-title">Добавить игрока в состав</h4>
            <div className="roster-add-row">
              <select
                className="admin-select roster-add-select"
                value={addUserId}
                onChange={e => setAddUserId(e.target.value)}
              >
                <option value="">— Свободные игроки —</option>
                {freePlayers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} {u.role ? `(${u.role})` : ''} · ELO: {u.elo || '—'}
                  </option>
                ))}
              </select>
              <button
                className="admin-btn roster-add-btn"
                onClick={handleAdd}
                disabled={!addUserId || processing === 'add'}
              >
                {processing === 'add' ? '...' : 'Добавить'}
              </button>
            </div>
            {freePlayers.length === 0 && (
              <p className="roster-add-empty">Нет свободных игроков</p>
            )}
          </div>

          {members.length === 0 ? (
            <div className="roster-placeholder">В этой команде нет игроков</div>
          ) : (
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Игрок</th>
                    <th>Роль</th>
                    <th>ELO</th>
                    <th>Флаги</th>
                    <th>Переместить в</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(member => {
                    const isCaptain = selectedTeam.captainId === member.id;
                    const captainProcId = `captain-${member.id}`;
                    return (
                      <tr key={member.id}>
                        <td>{member.name}</td>
                        <td>{member.role || '—'}</td>
                        <td>{member.elo || 'Не указан'}</td>
                        <td>
                          {isCaptain
                            ? <span className="roster-captain-badge">★ Капитан</span>
                            : (
                              <button
                                className="admin-btn roster-captain-btn small"
                                onClick={() => handleSetCaptain(member.id)}
                                disabled={processing === captainProcId}
                                title="Назначить капитаном"
                              >
                                {processing === captainProcId ? '...' : '★ Назначить'}
                              </button>
                            )
                          }
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            value={moveTarget[member.id] || ''}
                            onChange={e =>
                              setMoveTarget(prev => ({ ...prev, [member.id]: e.target.value }))
                            }
                          >
                            <option value="">Выбрать...</option>
                            {teams
                              .filter(t => t.id !== selectedTeamId)
                              .map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                          </select>
                        </td>
                        <td className="roster-actions">
                          <button
                            className="admin-btn roster-move-btn small"
                            onClick={() => handleMove(member.id)}
                            disabled={processing === member.id || !moveTarget[member.id]}
                          >
                            Перевести
                          </button>
                          <button
                            className="admin-btn delete small"
                            onClick={() => handleRemove(member.id)}
                            disabled={processing === member.id}
                          >
                            Убрать
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
