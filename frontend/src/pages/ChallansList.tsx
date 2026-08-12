import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

export default function ChallansList() {
  const [challans, setChallans] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string | number> = { page, limit: 10 };
      if (status) params.status = status;
      const res = await api.get('/challans', { params });
      setChallans(res.data.data);
      setTotalPages(res.data.pagination.totalPages || 1);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  return (
    <div>
      <div className="page-header">
        <h2>Sales Challans</h2>
        <Link to="/challans/new" className="btn">+ New Challan</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="toolbar">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <p className="muted">Loading...</p>
        ) : challans.length === 0 ? (
          <p className="muted">No challans found.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Challan #</th><th>Customer</th><th>Total Qty</th><th>Status</th><th>Date</th><th></th></tr>
            </thead>
            <tbody>
              {challans.map((c) => (
                <tr key={c.id}>
                  <td>{c.challanNumber}</td>
                  <td>{c.customer?.name}</td>
                  <td>{c.totalQuantity}</td>
                  <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                  <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td><Link to={`/challans/${c.id}`} className="link-btn">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="pagination">
          <button className="btn small secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn small secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
