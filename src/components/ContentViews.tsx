import { useState } from 'react';
import { Download, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Language, PolicySlug } from '../types';
import { MYSQL_REFERENCE_SQL, POLICY_CONTENT, RECIPES, WHY_CHOOSE_ITEMS } from '../data/staticContent';
import { SafeImage } from './SafeImage';

export function RecipesView({
  lang,
  onOpenProduct,
}: {
  lang: Language;
  onOpenProduct: (slug: string) => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#9B1C1C]">From Our Test Kitchen</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712] mt-1">
          {lang === 'mr' ? 'पारंपरिक भारतीय पाककृती' : 'Traditional Indian Recipes'}
        </h1>
        <p className="text-sm text-[#5C4B3E] mt-3 leading-relaxed">
          Heirloom dishes formulated around single-origin cold stone-ground spices.
        </p>
      </div>

      <div className="space-y-14">
        {RECIPES.map((r) => (
          <article key={r.id} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#E4DBD0] pb-12 last:border-b-0">
            <div className="lg:col-span-5 rounded-lg overflow-hidden bg-[#F5EFE6] border border-[#E4DBD0]">
              <SafeImage src={r.imageUrl} alt={r.titleEn} className="w-full h-full min-h-[260px] object-cover" />
            </div>
            <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs text-[#5C4B3E]">
                  {r.region} · {r.prepTime} · Serves {r.serves}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712] mt-1">
                  {lang === 'mr' ? r.titleMr : r.titleEn}
                </h2>
                <p className="text-sm text-[#3A2D25] mt-2 leading-relaxed">
                  {lang === 'mr' ? r.summaryMr : r.summaryEn}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-[#3A2D25]">
                <div>
                  <h3 className="font-semibold text-[#1F1712] mb-2">Ingredients</h3>
                  <ul className="space-y-1.5 list-disc pl-4">
                    {r.ingredientsEn.map((ing, i) => (
                      <li key={i}>{ing}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-[#1F1712] mb-2">Method</h3>
                  <ol className="space-y-1.5 list-decimal pl-4">
                    {r.stepsEn.map((st, i) => (
                      <li key={i}>{st}</li>
                    ))}
                  </ol>
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onOpenProduct(r.spiceUsedSlug)}
                  className="px-4 py-2 text-xs font-semibold bg-[#9B1C1C] text-white rounded-md hover:bg-[#7A1414]"
                >
                  Shop {r.spiceUsedName}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AboutView({ lang, onShop }: { lang: Language; onShop: () => void }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-medium text-[#9B1C1C]">Est. Kolhapur · Maharashtra</p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1F1712] leading-tight">
            Honest Indian spices, milled slow every Monday
          </h1>
          <p className="text-base text-[#3A2D25] leading-relaxed">
            Swadista Masala Co. partners directly with 18 family-owned spice estates across Kerala, Kashmir, Rajasthan, Gujarat, and Maharashtra. Every single harvest lot is sun-cured, cleaned, slow-roasted in small iron drums, and stone-ground below 40°C so natural volatile oils stay intact from our mill to your tadka pan.
          </p>
          <div>
            <button
              type="button"
              onClick={onShop}
              className="px-6 py-3 bg-[#9B1C1C] text-white text-sm font-semibold rounded-md hover:bg-[#7A1414]"
            >
              Explore Our Spices
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 rounded-lg overflow-hidden border border-[#E4DBD0]">
          <SafeImage
            src="/src/assets/images/hero_spice_atelier_1796576309913.jpg"
            alt="Swadista Masala Co. Kolhapur spice house"
            className="w-full h-full min-h-[320px] object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#E4DBD0] pt-12">
        {WHY_CHOOSE_ITEMS.map((item) => (
          <div key={item.num} className="space-y-2.5">
            <p className="font-mono text-xs text-[#9B1C1C] font-semibold">{item.num}.</p>
            <h2 className="font-display text-xl font-semibold text-[#1F1712]">
              {lang === 'mr' ? item.titleMr : item.titleEn}
            </h2>
            <p className="text-sm text-[#5C4B3E] leading-relaxed">
              {lang === 'mr' ? item.descMr : item.descEn}
            </p>
            <p className="text-xs font-medium text-[#1E5A3B] pt-1">{item.metric}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactView({ settings }: { settings: Record<string, string> }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Order / Bulk Enquiry');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const whatsappNum = settings.whatsapp_number || '919822001234';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send message.');
        return;
      }
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712]">Contact Us</h1>
          <p className="text-sm text-[#5C4B3E] mt-2 leading-relaxed">
            Questions about orders, wholesale restaurant packs, or festive corporate gift boxes? Reach our Kolhapur spice house directly.
          </p>
        </div>
        <div className="space-y-4 text-sm text-[#3A2D25]">
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 mt-1 text-[#9B1C1C] shrink-0" />
            <span>{settings.store_address || 'Plot 14, Shivaji Udyamnagar, Kolhapur, Maharashtra 416008'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#9B1C1C] shrink-0" />
            <span className="font-mono">
              {settings.store_phone && settings.store_phone !== '+91 22 4890 3210'
                ? settings.store_phone
                : '+91 9819046555'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#9B1C1C] shrink-0" />
            <span>{settings.store_email || 'care@swadistamasala.in'}</span>
          </div>
        </div>
        <a
          href={`https://wa.me/${whatsappNum.replace(/\D/g, '')}?text=${encodeURIComponent('Hello Swadista Masala Co., I have an enquiry about your spices.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1E5A3B] text-white text-sm font-semibold rounded-md hover:opacity-95"
        >
          <MessageCircle className="w-4 h-4" />
          WhatsApp Enquiry
        </a>
      </div>

      <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-[#E4DBD0] rounded-lg p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#1F1712]">Send a Message</h2>
        {sent && (
          <p className="text-sm text-[#1E5A3B] bg-[#1E5A3B]/10 border border-[#1E5A3B]/20 rounded-md px-4 py-3">
            Thank you. Your message has been saved and our team will reply within 1 business day.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email *</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Subject</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Message *</label>
          <textarea required minLength={8} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md" />
        </div>
        {error && <p className="text-xs text-[#9B1C1C]">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md disabled:opacity-60"
        >
          {submitting ? 'Sending…' : 'Send Enquiry'}
        </button>
      </form>
    </div>
  );
}

export function PolicyView({ slug }: { slug: PolicySlug }) {
  const doc = POLICY_CONTENT[slug];
  const downloadSql = () => {
    const blob = new Blob([MYSQL_REFERENCE_SQL], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'swadista_mysql8_schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 space-y-8">
      <div className="border-b border-[#E4DBD0] pb-6">
        <p className="text-xs text-[#5C4B3E]">{doc.updated}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712] mt-1">{doc.title}</h1>
      </div>
      <div className="space-y-6">
        {doc.sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[#1F1712]">{s.heading}</h2>
            <p className="text-sm text-[#3A2D25] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
      {slug === 'mysql-guide' && (
        <div className="pt-4 space-y-4">
          <button
            type="button"
            onClick={downloadSql}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1F1712] text-white text-sm font-semibold rounded-md hover:bg-[#3A2D25]"
          >
            <Download className="w-4 h-4" />
            Download MySQL 8+ Reference Schema (.sql)
          </button>
          <pre className="p-4 bg-[#1F1712] text-[#F5EFE6] text-xs font-mono rounded-lg overflow-x-auto max-h-96">
            {MYSQL_REFERENCE_SQL}
          </pre>
        </div>
      )}
    </div>
  );
}
