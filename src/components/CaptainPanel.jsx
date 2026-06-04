import { useCaptainTeam } from '../hooks/useCaptainTeam';
import { getFaceitEloLabel } from '../utils/faceit';
import '../styles/CaptainPanel.css';

export default function CaptainPanel() {
  const {
    captainTeam,
    members,
    loading,
    acting,
    roles,
    updateMemberRole,
    transferCaptainRole,
    kickPlayer,
  } = useCaptainTeam();

  if (loading || !captainTeam) return null;

  return (
    <section className="captain-panel">
      <div className="captain-panel-header">
        <div>
          <h3>Управление составом</h3>
          <p>Меняйте роли, исключайте игроков или передавайте капитанство.</p>
        </div>

        <span>{captainTeam.name}</span>
      </div>

      {members.length === 0 ? (
        <div className="captain-panel-empty">
          В команде пока нет других игроков
        </div>
      ) : (
        <div className="captain-member-list">
          {members.map((member) => (
            <article key={member.id} className="captain-member-card">
              <div className="captain-member-user">
                <img
                  src={member.avatar || '/strogo.jpg'}
                  alt={member.name}
                  onError={(e) => {
                    e.currentTarget.src = '/strogo.jpg';
                  }}
                />

                <div>
                  <strong>{member.name}</strong>
                  <div className="captain-member-tags">
                    <span>{member.role || 'Без роли'}</span>
                    <span>ELO: {getFaceitEloLabel(member)}</span>
                  </div>
                </div>
              </div>

              <div className="captain-member-actions">
                <select
                  value={member.role || ''}
                  onChange={(e) => updateMemberRole(member.id, e.target.value)}
                  disabled={acting === member.id}
                >
                  <option value="">Без роли</option>
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="captain-btn-primary"
                  disabled={acting === member.id}
                  onClick={async () => {
                    const ok = window.confirm(
                      `Передать капитанство игроку «${member.name}»?`
                    );

                    if (!ok) return;

                    const result = await transferCaptainRole(member);

                    if (!result.success) {
                      alert(result.message || 'Не удалось передать капитанство.');
                    }
                  }}
                >
                  Сделать капитаном
                </button>

                <button
                  type="button"
                  className="captain-btn-danger"
                  disabled={acting === member.id}
                  onClick={async () => {
                    const ok = window.confirm(
                      `Исключить игрока «${member.name}» из команды?`
                    );

                    if (!ok) return;

                    const result = await kickPlayer(member);

                    if (!result.success) {
                      alert(result.message || 'Не удалось исключить игрока.');
                    }
                  }}
                >
                  Исключить
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
