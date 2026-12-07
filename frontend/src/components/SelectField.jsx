import { useApi } from '../useApi.js';

// <select> yang opsinya diambil dari endpoint backend (mis. /prodi)
export default function SelectField({ field, value, onChange }) {
  const { data, loading } = useApi(field.optionsFrom);
  const opsi = Array.isArray(data) ? data : [];
  return (
    <select
      id={field.name}
      value={value}
      required={field.required}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{loading ? 'Memuat…' : field.required ? '— pilih —' : '— tidak ada —'}</option>
      {opsi.map((o) => (
        <option key={o._id} value={o._id}>{field.optionLabel(o)}</option>
      ))}
    </select>
  );
}
