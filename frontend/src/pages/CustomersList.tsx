import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

interface Customer {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  businessName: string | null;
  customerType: string;
  status: string;
  followUpDate: string | null;
}

export default function CustomersList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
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
      if (search) params.search = search;
      if (status) params.status = status;
      const res = await api.get('/customers', { params });
      setCustomers(res.data.data);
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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h2>Customers</h2>
        <Link to="/customers/new" className="btn">
          + Add Customer
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        <input
          placeholder="Search by name, mobile, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <button className="btn secondary" type="submit">Search</button>
      </form>

      <div className="card">
        {loading ? (
          <p className="muted">Loading...</p>
        ) : customers.length === 0 ? (
          <p className="muted">No customers found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Business</th>
                <th>Type</th>
                <th>Status</th>
                <th>Follow-up</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name || <span className="muted">(no name)</span>}</td>
                  <td>{c.mobile}</td>
                  <td>{c.businessName || '-'}</td>
                  <td>{c.customerType}</td>
                  <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                  <td>{c.followUpDate ? new Date(c.followUpDate).toLocaleDateString() : '-'}</td>
                  <td className="row-actions">
                    <Link to={`/customers/${c.id}`} className="link-btn">View</Link>
                    <Link to={`/customers/${c.id}/edit`} className="link-btn">Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="pagination">
          <button className="btn small secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Prev
          </button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn small secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
