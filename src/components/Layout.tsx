import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { DishModal } from './DishModal';
import { ConciergeDrawer } from './ConciergeDrawer';
import { ToastContainer } from './ToastContainer';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'motion/react';

export const Layout = () => {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin');
  const { bootstrap } = useStore();

  React.useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return (
    <div className="flex flex-col min-h-screen">
      {!isAdminPage && <Navbar />}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      {!isAdminPage && <Footer />}
      <DishModal />
      <ConciergeDrawer />
      <ToastContainer />
    </div>
  );
};
