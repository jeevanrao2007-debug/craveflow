import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { ShoppingBag, Menu, X, Sparkles, ShieldCheck } from 'lucide-react';
import { useStore } from '../store/useStore';
import { cn } from '../lib/utils';

export const Navbar = () => {
  const { cart, user, setConciergeOpen } = useStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const navLinks = [
    { name: 'Explore', href: '/explore' },
    { name: 'Orders', href: '/orders' },
    { name: 'Offers', href: '/offers' },
  ];

  return (
    <header className="sticky top-0 w-full z-50 bg-[#0f0705]/85 backdrop-blur-xl border-b border-white/10 shadow-sm">
      <div className="flex justify-between items-center px-4 md:px-8 py-4 max-w-7xl mx-auto">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-display text-2xl font-bold tracking-tight text-primary">CraveFlow</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <NavLink
              key={link.name}
              to={link.href}
              className={({ isActive }) =>
                cn(
                  'font-medium transition-colors duration-200 px-3 py-1.5 rounded-full text-sm',
                  isActive ? 'text-primary font-bold bg-primary/15' : 'text-white/75 hover:text-white hover:bg-white/5'
                )
              }
            >
              {link.name}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  'font-medium transition-colors duration-200 px-3 py-1.5 rounded-full text-sm inline-flex items-center gap-1.5',
                  isActive ? 'text-primary font-bold bg-primary/15' : 'text-amber-300 hover:bg-amber-400/10'
                )
              }
            >
              <ShieldCheck size={15} /> Admin
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setConciergeOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 hover:border-primary/50 hover:bg-primary/10 text-xs font-bold text-white transition-all"
          >
            <Sparkles size={14} className="text-primary" />
            AI Concierge
          </button>

          <Link
            to="/cart"
            aria-label={`Shopping bag with ${cartCount} items`}
            className="relative group p-2 rounded-full hover:bg-primary/15 transition-all text-primary"
          >
            <ShoppingBag className="w-6 h-6" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-[#0f0705]">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <Link to="/profile" aria-label="View profile" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-full border-2 border-primary/30 overflow-hidden group-hover:border-primary transition-colors">
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              </div>
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2 coral-gradient rounded-full text-white font-bold text-sm shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-white/80 hover:bg-white/10 rounded-full"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-[#140907]/95 backdrop-blur-xl border-t border-white/10 p-4 absolute w-full">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                className="p-3 text-base font-medium text-white hover:bg-primary/15 rounded-xl"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.name}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setConciergeOpen(true);
              }}
              className="p-3 text-base font-medium text-left text-primary-fixed hover:bg-primary/15 rounded-xl flex items-center gap-2"
            >
              <Sparkles size={16} className="text-primary" /> AI Craving Concierge
            </button>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="p-3 text-base font-medium text-amber-300 hover:bg-amber-400/10 rounded-xl flex items-center gap-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <ShieldCheck size={16} /> Admin Dashboard
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
