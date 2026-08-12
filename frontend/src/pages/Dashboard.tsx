import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    customers: 0,
    products: 0,
    lowStock: 0,
    draftChallans: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const [customersRes, productsRes, lowStockRes, draftsRes] = await Promise.all([
          api.get('/customers?limit=1'),
          api.get('/products?limit=1'),
          api.get('/products?lowStock=true&limit=100'),
          api.get('/challans?status=DRAFT&limit=1'),
        ]);
        setStats({
          customers: customersRes.data.pagination.total,
          products: productsRes.data.pagination.total,
          lowStock: lowStockRes.data.data.length,
          draftChallans: draftsRes.data.pagination.total,
        });
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  return (
    <div>
      <div className="page-header">
        <h2>Welcome, {user?.name}</h2>
      </div>

      {loading ? (
        <p className="muted">Loading dashboard...</p>
      ) : (
        <div className="stat-grid">
          <div className="card stat-card">
            <h3>Total Customers</h3>
            <p>{stats.customers}</p>
          </div>
          <div className="card stat-card">
            <h3>Total Products</h3>
            <p>{stats.products}</p>
          </div>
          <div className="card stat-card">
            <h3>Low Stock Items</h3>
            <p style={{ color: stats.lowStock > 0 ? 'var(--warn)' : undefined }}>{stats.lowStock}</p>
          </div>
          <div className="card stat-card">
            <h3>Draft Challans</h3>
            <p>{stats.draftChallans}</p>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Quick Start</h3>
        <p className="muted">
          Use the sidebar to manage customers (CRM), track product stock, and create sales challans.
          Your role is <strong>{user?.role}</strong>, so some actions may be restricted based on
          role-based permissions.
        </p>
      </div>
    </div>
  );
}
