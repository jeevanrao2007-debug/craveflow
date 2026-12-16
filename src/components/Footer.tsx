import React from 'react';
import { Link } from 'react-router-dom';
import { Globe, Share2, Mail } from 'lucide-react';
import { useStore } from '../store/useStore';

export const Footer = () => {
  const { notify } = useStore();

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.origin);
      }
      notify('CraveFlow link copied to clipboard!', 'info');
    } catch {
      notify('Share CraveFlow with friends at ' + window.location.origin, 'info');
    }
  };

  return (
    <footer className="w-full py-12 mt-auto bg-[#160a07] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 md:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="flex flex-col gap-4">
          <span className="font-display text-white text-3xl font-bold">CraveFlow</span>
          <p className="text-white/65 text-sm max-w-sm">
            Elevating the delivery experience to culinary heights. From the kitchen to your table, with style.
          </p>
          <div className="flex gap-3 mt-2">
            <Link
              to="/explore"
              aria-label="Explore restaurants"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-primary text-white transition-colors duration-200"
            >
              <Globe size={18} />
            </Link>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Copy CraveFlow link"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-primary text-white transition-colors duration-200"
            >
              <Share2 size={18} />
            </button>
            <Link
              to="/support/contact"
              aria-label="Contact CraveFlow"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-primary text-white transition-colors duration-200"
            >
              <Mail size={18} />
            </Link>
          </div>
        </div>
        <div className="flex flex-col md:items-end gap-6">
          <nav className="flex flex-wrap gap-x-8 gap-y-2 md:justify-end">
            {[
              { label: 'Privacy Policy', to: '/support/privacy' },
              { label: 'Terms of Service', to: '/support/terms' },
              { label: 'Help Center', to: '/support/help' },
              { label: 'Contact Us', to: '/support/contact' },
            ].map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="text-white/70 hover:text-primary transition-colors text-sm"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="text-white/50 text-xs">
            © 2026 CraveFlow Ecosystem. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
