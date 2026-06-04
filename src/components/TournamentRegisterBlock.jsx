import { Link } from 'react-router-dom';
import { useTournamentRegistration } from '../hooks/useTournamentRegistration';
import '../styles/TournamentRegisterBlock.css';

export default function TournamentRegisterBlock({ tournament, onUpdate }) {
  const {
    captainTeam,
    membersCount,
    isRegistered,
    canRegister,
    blockReason,
    loading,
    acting,
    register,
    unregister,
    minPlayers,
  } = useTournamentRegistration(tournament, onUpdate);

  if (loading || blockReason === 'not-captain') return null;

  if (blockReason === 'not-open' && !isRegistered) return null;

  return (
    <section className="trb-wrap">
      <h2 className="trb-title">Участие вашей команды</h2>

      {isRegistered && (
        <div className="trb-registered">
          <span className="trb-registered-badge">
            ✓ {captainTeam.name} зарегистрирована
          </span>
          {tournament.status === 'registration' && (
            <button
              className="trb-unregister-btn"
              onClick={unregister}
              disabled={acting}
            >
              {acting ? 'Отзываем...' : 'Отозвать заявку'}
            </button>
          )}
        </div>
      )}

      {!isRegistered && blockReason === 'need-players' && (
        <div className="trb-warning">
          <span className="trb-warning-icon">⚠️</span>
          <div className="trb-warning-text">
            <strong>
              Недостаточно игроков: {membersCount} из {minPlayers} необходимых
            </strong>
            <span>
              Пригласите ещё {minPlayers - membersCount} игроков.{' '}
              чтобы зарегистрировать{' '}
              <Link to={`/teams/${captainTeam.id}`}>{captainTeam.name}</Link>{' '}
              на турнир.
            </span>
          </div>
        </div>
      )}

      {!isRegistered && blockReason === 'full' && (
        <div className="trb-closed">
          <span>🔒</span>
          <span>Все слоты заняты — регистрация закрыта</span>
        </div>
      )}

      {canRegister && (
        <div className="trb-ready">
          <div className="trb-team-info">
            <span className="trb-team-name">{captainTeam.name}</span>
            <span className="trb-team-members">
              Игроков в составе: {membersCount}
            </span>
          </div>
          <button
            className="trb-register-btn"
            onClick={register}
            disabled={acting}
          >
            {acting ? 'Регистрируем...' : 'Зарегистрировать команду'}
          </button>
        </div>
      )}
    </section>
  );
}
