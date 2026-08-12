import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CustomersList from './pages/CustomersList';
import CustomerForm from './pages/CustomerForm';
import CustomerDetail from './pages/CustomerDetail';
import ProductsList from './pages/ProductsList';
import ProductForm from './pages/ProductForm';
import ProductDetail from './pages/ProductDetail';
import ChallansList from './pages/ChallansList';
import ChallanCreate from './pages/ChallanCreate';
import ChallanDetail from './pages/ChallanDetail';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

          <Route path="/customers" element={<ProtectedRoute><CustomersList /></ProtectedRoute>} />
          <Route path="/customers/new" element={<ProtectedRoute><CustomerForm /></ProtectedRoute>} />
          <Route path="/customers/:id" element={<ProtectedRoute><CustomerDetail /></ProtectedRoute>} />
          <Route path="/customers/:id/edit" element={<ProtectedRoute><CustomerForm /></ProtectedRoute>} />

          <Route path="/products" element={<ProtectedRoute><ProductsList /></ProtectedRoute>} />
          <Route path="/products/new" element={<ProtectedRoute><ProductForm /></ProtectedRoute>} />
          <Route path="/products/:id" element={<ProtectedRoute><ProductDetail /></ProtectedRoute>} />
          <Route path="/products/:id/edit" element={<ProtectedRoute><ProductForm /></ProtectedRoute>} />

          <Route path="/challans" element={<ProtectedRoute><ChallansList /></ProtectedRoute>} />
          <Route path="/challans/new" element={<ProtectedRoute><ChallanCreate /></ProtectedRoute>} />
          <Route path="/challans/:id" element={<ProtectedRoute><ChallanDetail /></ProtectedRoute>} />

          <Route path="*" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
