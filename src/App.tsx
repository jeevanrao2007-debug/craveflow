/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Explore } from './pages/Explore';
import { Offers } from './pages/Offers';
import { RestaurantDetail } from './pages/RestaurantDetail';
import { Cart } from './pages/Cart';
import { Checkout as CheckoutPage } from './pages/Checkout';
import { OrderSuccess } from './pages/OrderSuccess';
import { Profile } from './pages/Profile';
import { AdminDashboard } from './pages/AdminDashboard';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { SupportPage } from './pages/SupportPage';
import { useStore } from './store/useStore';

const NotFound = () => (
  <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-6">
    <h1 className="font-display text-6xl font-bold text-primary">404</h1>
    <p className="text-xl text-white/75">That page isn&apos;t on the menu.</p>
    <Link to="/" className="inline-block px-8 py-4 coral-gradient rounded-full font-bold text-white">
      Return Home
    </Link>
  </div>
);

export default function App() {
  const { user } = useStore();

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="explore" element={<Explore />} />
          <Route path="offers" element={<Offers />} />
          <Route path="restaurant/:id" element={<RestaurantDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={user ? <CheckoutPage /> : <Navigate to="/login" />} />
          <Route path="order-success" element={<OrderSuccess />} />
          <Route path="orders" element={user ? <Profile /> : <Navigate to="/login" />} />
          <Route path="profile" element={user ? <Profile /> : <Navigate to="/login" />} />
          <Route path="login" element={!user ? <Login /> : <Navigate to="/" />} />
          <Route path="signup" element={!user ? <Signup /> : <Navigate to="/" />} />
          <Route path="support/:topic" element={<SupportPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="/admin"
          element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" />}
        />
      </Routes>
    </Router>
  );
}
