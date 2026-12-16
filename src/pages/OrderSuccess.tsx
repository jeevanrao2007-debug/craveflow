import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle, ArrowRight, PartyPopper, Award } from 'lucide-react';
import { motion } from 'motion/react';
import { Order } from '../types';

export const OrderSuccess = () => {
  const location = useLocation();
  const order = (location.state as { order?: Order } | null)?.order;

  return (
    <div className="max-w-7xl mx-auto px-6 py-24 flex flex-col items-center text-center">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', damping: 10, stiffness: 100 }}
        className="w-28 h-28 bg-primary/20 text-primary rounded-full flex items-center justify-center mb-8 shadow-[0_0_50px_rgba(181,28,1,0.3)]"
      >
        <CheckCircle size={56} />
      </motion.div>

      <h1 className="font-display text-5xl md:text-7xl mb-4 flex items-center gap-4 text-white">
        Order Confirmed <PartyPopper className="text-primary" />
      </h1>
      {order && (
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3 text-sm">
          <span className="px-4 py-1.5 rounded-full bg-white/10 font-mono font-bold text-primary-fixed">
            {order.id}
          </span>
          <span className="px-4 py-1.5 rounded-full bg-white/10 text-white/85">
            ETA: {order.eta || '25-35 min'}
          </span>
          {order.pointsEarned && (
            <span className="px-4 py-1.5 rounded-full bg-primary/20 text-primary-fixed inline-flex items-center gap-1.5 font-semibold">
              <Award size={14} /> +{order.pointsEarned} pts earned
            </span>
          )}
        </div>
      )}
      <p className="text-lg text-white/70 max-w-xl mb-10 leading-relaxed">
        Your order has been sent to the kitchen{order?.rider ? ` and assigned to courier ${order.rider.name}` : ''}. Follow live status updates in your order tracker.
      </p>

      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          to="/orders"
          className="px-10 py-4 glass-panel rounded-full font-display font-bold text-white hover:bg-white/10 transition-all"
        >
          Track Order
        </Link>
        <Link
          to="/explore"
          className="px-10 py-4 coral-gradient rounded-full font-display font-bold text-white shadow-xl flex items-center justify-center gap-2 group"
        >
          Keep Exploring
          <ArrowRight className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
};
