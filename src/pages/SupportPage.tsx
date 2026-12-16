import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Shield, FileText, HelpCircle, Mail, Send } from 'lucide-react';
import { useStore } from '../store/useStore';

const TOPICS: Record<string, { title: string; subtitle: string; icon: any; sections: Array<{ heading: string; body: string }> }> = {
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How CraveFlow protects your account, delivery locations, and order preferences.',
    icon: Shield,
    sections: [
      {
        heading: 'Data We Collect',
        body: 'We store your profile details, saved delivery addresses, favorite kitchens, and order history solely to fulfill deliveries and personalize your recommendations.',
      },
      {
        heading: 'Session Security',
        body: 'Authentication uses bcrypt password hashing and signed HttpOnly cookies so your credentials remain protected.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Clear guidelines for ordering, cancellations, and CraveFlow Gold benefits.',
    icon: FileText,
    sections: [
      {
        heading: 'Order Cancellations',
        body: 'Orders in "Order Placed" or "Preparing" status can be cancelled directly from your Orders page.',
      },
      {
        heading: 'Promotions & Loyalty Points',
        body: 'Earn 2 points per dollar spent. Reaching 2,000 points automatically unlocks CraveFlow Gold free priority delivery.',
      },
    ],
  },
  help: {
    title: 'Help Center',
    subtitle: 'Quick answers on tracking orders, promo codes, and dietary filters.',
    icon: HelpCircle,
    sections: [
      {
        heading: 'How do I track an active delivery?',
        body: 'Visit the Orders page and click the chevron icon on any order to see the 5-step progress tracker, ETA, and assigned courier.',
      },
      {
        heading: 'Available Promo Codes',
        body: 'Try CRAVE50 (50% off $25+), FREEDEL (free delivery $18+), or CHEF10 ($10 off $45+) on the Offers page or in your bag.',
      },
    ],
  },
  contact: {
    title: 'Contact Concierge Support',
    subtitle: 'Need help with an active order or partner restaurant inquiry? Send us a note.',
    icon: Mail,
    sections: [],
  },
};

export const SupportPage = () => {
  const { topic = 'help' } = useParams();
  const { notify } = useStore();
  const content = TOPICS[topic] || TOPICS.help;
  const Icon = content.icon;

  const [message, setMessage] = React.useState('');
  const [email, setEmail] = React.useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setMessage('');
    setEmail('');
    notify('Message sent to CraveFlow Support! We reply within 15 minutes.', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 pb-24 space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-primary">
        <ArrowLeft size={16} /> Back to Home
      </Link>

      <div className="glass-panel p-8 md:p-12 rounded-[36px] border border-white/10 space-y-6">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-primary/20 text-primary">
            <Icon size={24} />
          </div>
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-white">{content.title}</h1>
            <p className="text-white/65 text-sm mt-1">{content.subtitle}</p>
          </div>
        </div>

        {content.sections.length > 0 ? (
          <div className="space-y-6 pt-4">
            {content.sections.map((sec) => (
              <div key={sec.heading} className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <h2 className="font-display text-lg font-bold text-white">{sec.heading}</h2>
                <p className="text-sm text-white/75 leading-relaxed">{sec.body}</p>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 text-white outline-none focus:ring-2 focus:ring-primary"
            />
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our concierge team help?"
              className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 text-white outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="px-8 py-4 coral-gradient rounded-full font-bold text-white inline-flex items-center gap-2"
            >
              <Send size={16} /> Send Message
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
