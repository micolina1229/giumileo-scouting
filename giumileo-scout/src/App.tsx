import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
  Building2, 
  Upload, 
  Search, 
  History, 
  Settings, 
  Plus, 
  Play, 
  Square, 
  RefreshCw, 
  Download, 
  FileUp, 
  Trash2, 
  LayoutDashboard,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Network
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

import { CompanyInput, EnrichmentResult, AppState } from './types';
import { usePersistence } from './hooks/usePersistence';
import { AIService } from './services/aiService';
import { cn } from './lib/utils';

// Components
import { ErrorBanner } from './components/ErrorBanner';
import { InputList } from './components/InputList';
import { ResultsTable } from './components/ResultsTable';
import { CompanyDetailsModal } from './components/CompanyDetailsModal';

const TABS = [
  { id: 'loading', label: 'Caricamento', icon: Upload },
  { id: 'results', label: 'Risultati', icon: Database },
  { id: 'history', label: 'Sessione', icon: History },
] as const;

type TabId = typeof TABS[number]['id'];

export default function App() {
  const { state, updateState, resetSession, saveToStorage } = usePersistence();
  const [activeTab, setActiveTab] = useState<TabId>('loading');
  const [inputText, setInputText] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [selectedResult, setSelectedResult] = useState<EnrichmentResult | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const aiService = useRef<AIService | null>(null);
  const abortController = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      aiService.current = new AIService();
    } catch (e: any) {
      if (e.message === "AI_CONFIG_MISSING") {
        setError("Configurazione AI non disponibile in questo ambiente. Controlla le impostazioni del progetto.");
      }
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAddInputs = useCallback(() => {
    if (!inputText.trim()) return;
    
    const newQueries = inputText.split('\n')
      .map(q => q.trim())
      .filter(q => q.length > 0);
    
    const newInputs: CompanyInput[] = newQueries.map(query => ({
      id: Math.random().toString(36).substring(7),
      query,
      locationFilter: locationFilter.trim() || undefined,
      status: 'pending',
      selected: true,
      retryCount: 0
    }));

    updateState(prev => ({ inputs: [...prev.inputs, ...newInputs] }));
    setInputText('');
  }, [inputText, locationFilter, updateState]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      if (!data) return;

      let queries: string[] = [];
      if (file.name.endsWith('.csv')) {
        const results = Papa.parse(data as string, { header: false });
        queries = results.data.flat() as string[];
      } else {
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
        queries = json.flat() as string[];
      }

      const newInputs: CompanyInput[] = queries
        .map(q => String(q).trim())
        .filter(q => q.length > 0)
        .map(query => ({
          id: Math.random().toString(36).substring(7),
          query,
          locationFilter: locationFilter.trim() || undefined,
          status: 'pending',
          selected: true,
          retryCount: 0
        }));

      updateState(prev => ({ inputs: [...prev.inputs, ...newInputs] }));
    };

    if (file.name.endsWith('.csv')) {
      reader.readAsText(file);
    } else {
      reader.readAsBinaryString(file);
    }
  };

  const startProcessing = async () => {
    if (!aiService.current) return;
    if (state.isProcessing) return;

    const toProcess = state.inputs.filter(i => i.selected && i.status !== 'completed');
    if (toProcess.length === 0) return;

    updateState({ isProcessing: true });
    abortController.current = new AbortController();

    for (const input of toProcess) {
      if (abortController.current.signal.aborted) break;

      // Update status to processing
      updateState(prev => ({
        inputs: prev.inputs.map(i => i.id === input.id ? { ...i, status: 'processing' } : i)
      }));

      let success = false;
      let attempts = 0;
      const maxRetries = 3;

      while (!success && attempts < maxRetries) {
        try {
          if (abortController.current.signal.aborted) break;
          
          const resultData = await aiService.current.enrichCompany(input.query, input.locationFilter);
          
          const newResult: EnrichmentResult = {
            id: Math.random().toString(36).substring(7),
            inputQuery: input.query,
            data: resultData,
            timestamp: Date.now()
          };

          updateState(prev => ({
            results: [newResult, ...prev.results],
            inputs: prev.inputs.map(i => i.id === input.id ? { ...i, status: 'completed' } : i)
          }));
          success = true;
        } catch (e: any) {
          attempts++;
          if (e.message === "RATE_LIMIT_EXCEEDED") {
            // Wait longer for rate limit
            await new Promise(resolve => setTimeout(resolve, 5000 * attempts));
          } else {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
          }
          
          if (attempts === maxRetries) {
            updateState(prev => ({
              inputs: prev.inputs.map(i => i.id === input.id ? { 
                ...i, 
                status: 'error', 
                error: e.message || "Errore sconosciuto" 
              } : i)
            }));
          }
        }
      }
      
      // Small delay between requests to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    updateState(prev => ({ 
      isProcessing: false,
      inputs: prev.inputs.filter(i => i.status !== 'completed')
    }));
  };

  const stopProcessing = () => {
    abortController.current?.abort();
    updateState({ isProcessing: false });
  };

  const exportToCSV = () => {
    const csvData = state.results.map(r => ({
      Query: r.inputQuery,
      ...r.data
    }));
    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `arricchimento_aziende_${Date.now()}.csv`;
    link.click();
  };

  const exportToXLSX = () => {
    const data = state.results.map(r => ({
      Query: r.inputQuery,
      ...r.data
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Risultati");
    XLSX.writeFile(workbook, `arricchimento_aziende_${Date.now()}.xlsx`);
  };

  const exportSession = () => {
    const sessionData = {
      inputs: state.inputs,
      results: state.results,
      timestamp: Date.now()
    };
    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sessione_aziende_${Date.now()}.json`;
    link.click();
  };

  const importSession = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const json = JSON.parse(evt.target?.result as string);
        updateState({
          inputs: json.inputs || [],
          results: json.results || []
        });
      } catch (e) {
        setError("Impossibile importare la sessione: file non valido.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">GiuMiLeo scout</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI-Powered B2B Intelligence</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                  activeTab === tab.id 
                    ? "bg-white text-indigo-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {!isOnline && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg border border-amber-100">
                <Network className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Offline</span>
              </div>
            )}
            <button 
              onClick={resetSession}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
              title="Reset Sessione"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <ErrorBanner message={error || ''} onClose={() => setError(null)} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'loading' && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Input Section */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Plus className="w-4 h-4 text-indigo-600" />
                      Nuova Ricerca
                    </h3>
                    
                    <div className="space-y-3">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Aziende (una per riga)
                      </label>
                      <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="es: Apple Italia&#10;Google Italy&#10;01234567890"
                        className="w-full h-40 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none font-mono"
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Filtro Sede (opzionale)
                      </label>
                      <input
                        type="text"
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        placeholder="es: Milano, Lombardia"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      />
                    </div>

                    <button
                      onClick={handleAddInputs}
                      disabled={!inputText.trim()}
                      className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Aggiungi alla lista
                    </button>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-100"></div>
                      </div>
                      <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                        <span className="bg-white px-2 text-slate-400">Oppure</span>
                      </div>
                    </div>

                    <label className="w-full py-3 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-100 transition-all flex items-center justify-center gap-2 cursor-pointer">
                      <FileUp className="w-4 h-4" />
                      Carica CSV / Excel
                      <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>

                  {/* Processing Controls */}
                  {state.inputs.length > 0 && (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Azioni Batch</h3>
                      <div className="flex flex-col gap-3">
                        {!state.isProcessing ? (
                          <button
                            onClick={startProcessing}
                            disabled={!state.inputs.some(i => i.selected && i.status !== 'completed')}
                            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            <Play className="w-5 h-5" />
                            Avvia Ricerca Selezionate
                          </button>
                        ) : (
                          <button
                            onClick={stopProcessing}
                            className="w-full py-4 bg-red-600 text-white rounded-xl font-bold shadow-lg shadow-red-100 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                          >
                            <Square className="w-5 h-5" />
                            Interrompi Ricerca
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* List Section */}
                <div className="lg:col-span-2 space-y-6">
                  {state.isProcessing && (
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
                      <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <span>Avanzamento Batch</span>
                        <span>
                          {state.inputs.filter(i => i.status === 'completed').length} / {state.inputs.filter(i => i.selected).length}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-indigo-600"
                          initial={{ width: 0 }}
                          animate={{ 
                            width: `${(state.inputs.filter(i => i.status === 'completed').length / state.inputs.filter(i => i.selected).length) * 100}%` 
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {state.inputs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Upload className="w-8 h-8 text-slate-300" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900">Nessuna azienda in lista</h3>
                      <p className="text-slate-500 max-w-xs text-center mt-2">
                        Inserisci i nomi delle aziende o carica un file per iniziare l'arricchimento.
                      </p>
                    </div>
                  ) : (
                    <InputList 
                      inputs={state.inputs}
                      isProcessing={state.isProcessing}
                      onToggleSelect={(id) => updateState(prev => ({ 
                        inputs: prev.inputs.map(i => i.id === id ? { ...i, selected: !i.selected } : i) 
                      }))}
                      onSelectAll={() => updateState(prev => ({ 
                        inputs: prev.inputs.map(i => ({ ...i, selected: true })) 
                      }))}
                      onDeselectAll={() => updateState(prev => ({ 
                        inputs: prev.inputs.map(i => ({ ...i, selected: false })) 
                      }))}
                      onRemove={(id) => updateState(prev => ({ 
                        inputs: prev.inputs.filter(i => i.id !== id) 
                      }))}
                    />
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'results' && (
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
            >
              <ResultsTable 
                results={state.results}
                onExportCSV={exportToCSV}
                onExportXLSX={exportToXLSX}
                onExportJSON={exportSession}
                onViewDetails={setSelectedResult}
                onDeleteResult={(id) => updateState(prev => ({
                  results: prev.results.filter(r => r.id !== id)
                }))}
                onClearResults={() => {
                  updateState({ results: [] });
                }}
              />
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 text-center">
                <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <History className="w-10 h-10 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Gestione Sessione</h2>
                  <p className="text-slate-500 mt-2">
                    Esporta i tuoi dati per riprendere il lavoro in un secondo momento o su un altro dispositivo.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                  <button
                    onClick={exportSession}
                    className="flex flex-col items-center gap-3 p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-slate-100 transition-all group"
                  >
                    <Download className="w-8 h-8 text-indigo-600 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold text-slate-900">Esporta Sessione</span>
                  </button>
                  <label className="flex flex-col items-center gap-3 p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-slate-100 transition-all group cursor-pointer">
                    <Upload className="w-8 h-8 text-indigo-600 group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-bold text-slate-900">Importa Sessione</span>
                    <input type="file" accept=".json" onChange={importSession} className="hidden" />
                  </label>
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                    <span>Ultimo salvataggio automatico</span>
                    <span>{new Date(state.lastSaved).toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-between z-40">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              activeTab === tab.id ? "text-indigo-600" : "text-slate-400"
            )}
          >
            <tab.icon className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Modals */}
      <CompanyDetailsModal 
        result={selectedResult} 
        onClose={() => setSelectedResult(null)} 
      />

      {/* Footer Disclaimer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 mb-20 md:mb-0">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <p className="text-xs text-slate-400 max-w-2xl mx-auto leading-relaxed">
            I dati forniti provengono da fonti pubbliche e sono elaborati tramite intelligenza artificiale. 
            Questo strumento non costituisce certificazione ufficiale. Si consiglia di verificare i dati critici presso i registri competenti.
            In conformità al GDPR, non vengono memorizzati dati sensibili oltre la durata della sessione locale.
          </p>
          <div className="flex items-center justify-center gap-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">
            <span>GDPR Compliant</span>
            <span>•</span>
            <span>Public Data Only</span>
            <span>•</span>
            <span>AI Powered</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
