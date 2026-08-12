import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string | null;
  unitPrice: string;
  currentStock: number;
  minStockAlert: number;
  location: string | null;
}

export default function ProductsList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string | number | boolean> = { page, limit: 10 };
      if (search) params.search = search;
      if (lowStock) params.lowStock = true;
      const res = await api.get('/products', { params });
      setProducts(res.data.data);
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
  }, [page, lowStock]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h2>Products &amp; Inventory</h2>
        <Link to="/products/new" className="btn">+ Add Product</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        <input placeholder="Search by name, SKU, category..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={lowStock} onChange={(e) => { setLowStock(e.target.checked); setPage(1); }} />
          Low stock only
        </label>
        <button className="btn secondary" type="submit">Search</button>
      </form>

      <div className="card">
        {loading ? (
          <p className="muted">Loading...</p>
        ) : products.length === 0 ? (
          <p className="muted">No products found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Location</th><th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.sku}</td>
                  <td>{p.category || '-'}</td>
                  <td>₹{Number(p.unitPrice).toFixed(2)}</td>
                  <td style={{ color: p.currentStock <= p.minStockAlert ? 'var(--danger)' : undefined }}>
                    {p.currentStock} {p.currentStock <= p.minStockAlert && '⚠'}
                  </td>
                  <td>{p.location || '-'}</td>
                  <td className="row-actions">
                    <Link to={`/products/${p.id}`} className="link-btn">View</Link>
                    <Link to={`/products/${p.id}/edit`} className="link-btn">Edit</Link>
                  </td>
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
