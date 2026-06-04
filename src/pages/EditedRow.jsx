import '../styles/EditedRow.css';

export default function EditedRow({ isEdited, label, name, value, onChange, disabled = false }) {
  if (isEdited) {
    return (
      <div className="form-group">
        <label className="label">{label}:</label>
        <input
          type="text"
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={disabled ? 'input-disabled' : 'input'}
        />
      </div>
    );
  }

  return (
    <div className="row">
      <strong>{label}:</strong>
      <span>{value}</span>
    </div>
  );
}
