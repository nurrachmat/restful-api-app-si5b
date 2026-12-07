export default function Pagination({ page, totalPages, total, onChange }) {
  if (!total) return null;
  return (
    <div className="pagination">
      <span className="redup">{total} data</span>
      <div className="pagination-tombol">
        <button className="btn tipis" disabled={page <= 1} onClick={() => onChange(page - 1)}>‹ Sebelumnya</button>
        <span>Halaman {page} dari {totalPages}</span>
        <button className="btn tipis" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Berikutnya ›</button>
      </div>
    </div>
  );
}
