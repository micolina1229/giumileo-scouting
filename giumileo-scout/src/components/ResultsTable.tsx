import React from 'react';
import { Download, Search, FileJson, Copy, ExternalLink, Info, Trash2 } from 'lucide-react';
import { EnrichmentResult } from '../types';
import { cn } from '../lib/utils';

interface ResultsTableProps {
  results: EnrichmentResult[];
  onExportCSV: () => void;
  onExportXLSX: () => void;
  onExportJSON: () => void;
  onViewDetails: (result: EnrichmentResult) => void;
  onDeleteResult: (id: string) => void;
  onClearResults: () => void;
}

export const ResultsTable: React.FC<ResultsTableProps> = ({
  results,
  onExportCSV,
  onExportXLSX,
  onExportJSON,
  onViewDetails,
  onDeleteResult,
  onClearResults
}) => {
  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
          <Search className="w-8 h-8 text-slate-300" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Nessun risultato</h3>
        <p className="text-slate-500 max-w-xs text-center mt-2">
          Avvia una ricerca dalla scheda Caricamento per vedere qui i dati arricchiti.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          Aziende Arricchite
          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full">
            {results.length}
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={onExportCSV}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Download className="w-4 h-4" /> CSV
          </button>
          <button
            onClick={onExportXLSX}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Download className="w-4 h-4" /> Excel
          </button>
          <button
            onClick={onExportJSON}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <FileJson className="w-4 h-4" /> Sessione JSON
          </button>
          <div className="w-px h-6 bg-slate-200 mx-1" />
          <button
            onClick={onClearResults}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 bg-white border border-red-100 rounded-lg hover:bg-red-50 transition-colors"
            title="Svuota tutti i risultati"
          >
            <Trash2 className="w-4 h-4" /> Svuota
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Ragione Sociale</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">P.IVA / C.F.</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Stato</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Città</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Confidence</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((result) => (
                <tr key={result.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="p-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-900 truncate max-w-[200px]" title={result.data.ragione_sociale_completa}>
                        {result.data.ragione_sociale_completa}
                      </span>
                      <span className="text-xs text-slate-500">{result.data.settore}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className={cn("text-xs font-mono", result.data.partita_iva === 'n/d' ? 'text-slate-400 italic' : 'text-slate-700')}>
                          {result.data.partita_iva}
                        </span>
                        {result.data.partita_iva !== 'n/d' && (
                          <button 
                            onClick={() => navigator.clipboard.writeText(result.data.partita_iva)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-600 transition-all"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <span className={cn("text-[10px] font-mono", result.data.codice_fiscale === 'n/d' ? 'text-slate-400 italic' : 'text-slate-500')}>
                        {result.data.codice_fiscale}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <StatusBadge status={result.data.stato_attivita} />
                  </td>
                  <td className="p-4">
                    <span className="text-sm text-slate-600">{result.data.citta} ({result.data.provincia})</span>
                  </td>
                  <td className="p-4">
                    <ConfidenceIndicator score={result.data.confidence_score} />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onViewDetails(result)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Dettagli"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                      {result.data.sito_web !== 'n/d' && (
                        <a
                          href={result.data.sito_web.startsWith('http') ? result.data.sito_web : `https://${result.data.sito_web}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Visita sito"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        onClick={() => onDeleteResult(result.id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Elimina"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  let colors = "bg-slate-100 text-slate-600";
  
  if (s.includes('attiva')) colors = "bg-emerald-100 text-emerald-700";
  else if (s.includes('sospesa') || s.includes('liquidazione') || s.includes('concordato')) colors = "bg-amber-100 text-amber-700";
  else if (s.includes('chiusa') || s.includes('cessata') || s.includes('fallita')) colors = "bg-red-100 text-red-700";

  return (
    <span className={cn("inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", colors)}>
      {status}
    </span>
  );
};

const ConfidenceIndicator: React.FC<{ score: number | string }> = ({ score }) => {
  const s = typeof score === 'number' ? score : 0;
  let color = "bg-red-500";
  if (s >= 80) color = "bg-emerald-500";
  else if (s >= 50) color = "bg-amber-500";

  return (
    <div className="flex flex-col gap-1 w-20">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold text-slate-500">{s}%</span>
      </div>
      <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-500", color)} 
          style={{ width: `${s}%` }} 
        />
      </div>
    </div>
  );
};
