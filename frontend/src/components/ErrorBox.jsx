export default function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      <b>{error.message}</b>
      {Array.isArray(error.detail) && error.detail.length > 0 && (
        <ul>{error.detail.map((d) => <li key={d}>{d}</li>)}</ul>
      )}
    </div>
  );
}
