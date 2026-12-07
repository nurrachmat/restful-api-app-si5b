import { useEffect, useRef, useState } from 'react';
import ErrorBox from './ErrorBox.jsx';
import SelectField from './SelectField.jsx';

// Dialog formulir generik. `initial` berisi nilai awal per field (string),
// `onSubmit(values)` dipanggil dengan nilai akhir dan boleh melempar ApiError.
export default function FormDialog({ title, fields, initial, onSubmit, onClose }) {
  const ref = useRef(null);
  const [values, setValues] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dlg = ref.current;
    dlg.showModal();
    return () => dlg.close();
  }, []);

  const ubah = (name, v) => setValues((s) => ({ ...s, [name]: v }));

  const kirim = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <form onSubmit={kirim}>
        <h2>{title}</h2>
        <ErrorBox error={error} />
        {fields.map((f) => (
          <label key={f.name} htmlFor={f.name} className="field">
            <span>{f.label}{f.required && <i className="wajib"> *</i>}</span>
            {f.type === 'select' ? (
              <SelectField field={f} value={values[f.name] ?? ''} onChange={(v) => ubah(f.name, v)} />
            ) : (
              <input
                id={f.name}
                type={f.type || 'text'}
                value={values[f.name] ?? ''}
                placeholder={f.placeholder}
                required={f.required}
                onChange={(e) => ubah(f.name, e.target.value)}
              />
            )}
          </label>
        ))}
        <div className="aksi-dialog">
          <button type="button" className="btn tipis" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="btn utama" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
