import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Building2, MapPin, Globe, Activity, TrendingUp, Cpu, ShieldCheck, BarChart3, MessageSquare } from 'lucide-react';
import { EnrichmentResult } from '../types';
import { cn } from '../lib/utils';

interface CompanyDetailsModalProps {
  result: EnrichmentResult | null;
  onClose: () => void;
}

export const CompanyDetailsModal: React.FC<CompanyDetailsModalProps> = ({ result, onClose }) => {
  if (!result) return null;

  const { data } = result;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 leading-tight">
                  {data.ragione_sociale_completa}
                </h2>
                <p className="text-sm text-slate-500 flex items-center gap-2">
                  {data.forma_giuridica} • {data.settore}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Main Info Card */}
              <div className="md:col-span-2 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoCard 
                    icon={<MapPin className="w-4 h-4" />} 
                    label="Sede Legale" 
                    value={`${data.indirizzo}, ${data.citta} (${data.provincia}), ${data.regione}`}
                  />
                  <InfoCard 
                    icon={<Globe className="w-4 h-4" />} 
                    label="Sito Web" 
                    value={data.sito_web}
                    isLink
                  />
                  <InfoCard 
                    icon={<ShieldCheck className="w-4 h-4" />} 
                    label="Partita IVA" 
                    value={data.partita_iva}
                    isMono
                  />
                  <InfoCard 
                    icon={<ShieldCheck className="w-4 h-4" />} 
                    label="Codice Fiscale" 
                    value={data.codice_fiscale}
                    isMono
                  />
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-600" />
                    Note e Suggerimenti
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed italic">
                    {data.note || "Nessuna nota aggiuntiva disponibile."}
                  </p>
                </div>
              </div>

              {/* Insights Sidebar (Bento Style) */}
              <div className="space-y-4">
                <InsightCard 
                  icon={<Activity className="w-4 h-4" />} 
                  label="Stato Attività" 
                  value={data.stato_attivita}
                  variant={data.stato_attivita.toLowerCase().includes('attiva') ? 'success' : 'warning'}
                />
                <InsightCard 
                  icon={<TrendingUp className="w-4 h-4" />} 
                  label="Crescita" 
                  value={data.growth_score}
                />
                <InsightCard 
                  icon={<Cpu className="w-4 h-4" />} 
                  label="Maturità Digitale" 
                  value={data.digital_maturity}
                />
                <InsightCard 
                  icon={<BarChart3 className="w-4 h-4" />} 
                  label="Market Sentiment" 
                  value={data.market_sentiment}
                />
                <div className="p-4 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-100">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1">Tech Stack</h4>
                  <p className="text-xs font-medium leading-normal">{data.tech_stack_prediction}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
              Confidence Score: {data.confidence_score}%
            </span>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors"
            >
              Chiudi
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

const InfoCard: React.FC<{ icon: React.ReactNode; label: string; value: string; isLink?: boolean; isMono?: boolean }> = ({ 
  icon, label, value, isLink, isMono 
}) => (
  <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
    <div className="flex items-center gap-2 text-slate-400 mb-1">
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </div>
    {isLink && value !== 'n/d' ? (
      <a 
        href={value.startsWith('http') ? value : `https://${value}`} 
        target="_blank" 
        rel="noopener noreferrer"
        className="text-sm font-semibold text-indigo-600 hover:underline truncate block"
      >
        {value}
      </a>
    ) : (
      <p className={cn(
        "text-sm font-semibold text-slate-900 truncate",
        isMono && "font-mono",
        value === 'n/d' && "text-slate-400 italic font-normal"
      )}>
        {value}
      </p>
    )}
  </div>
);

const InsightCard: React.FC<{ icon: React.ReactNode; label: string; value: string; variant?: 'default' | 'success' | 'warning' }> = ({ 
  icon, label, value, variant = 'default' 
}) => {
  const colors = {
    default: "bg-slate-50 text-slate-900 border-slate-100",
    success: "bg-emerald-50 text-emerald-900 border-emerald-100",
    warning: "bg-amber-50 text-amber-900 border-amber-100",
  };

  return (
    <div className={cn("p-4 rounded-2xl border transition-colors", colors[variant])}>
      <div className="flex items-center gap-2 opacity-60 mb-1">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm font-bold leading-tight">{value}</p>
    </div>
  );
};
