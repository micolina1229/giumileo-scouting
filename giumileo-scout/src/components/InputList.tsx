import React from 'react';
import { CheckCircle2, AlertCircle, Clock, Loader2, Play, Square, Trash2, CheckSquare, Square as SquareIcon } from 'lucide-react';
import { CompanyInput } from '../types';
import { cn } from '../lib/utils';

interface InputListProps {
  inputs: CompanyInput[];
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onRemove: (id: string) => void;
  isProcessing: boolean;
}

export const InputList: React.FC<InputListProps> = ({
  inputs,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onRemove,
  isProcessing
}) => {
  if (inputs.length === 0) return null;

  const selectedCount = inputs.filter(i => i.selected).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={onSelectAll}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            <CheckSquare className="w-4 h-4" />
            Seleziona tutto
          </button>
          <button
            onClick={onDeselectAll}
            className="text-sm font-medium text-slate-500 hover:text-slate-600 flex items-center gap-1"
          >
            <SquareIcon className="w-4 h-4" />
            Deseleziona tutto
          </button>
        </div>
        <span className="text-sm text-slate-500 font-medium">
          {selectedCount} di {inputs.length} selezionate
        </span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="max-h-[400px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr>
                <th className="p-4 w-10"></th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Query</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Filtro Sede</th>
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Stato</th>
                <th className="p-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inputs.map((input) => (
                <tr key={input.id} className={cn(
                  "hover:bg-slate-50 transition-colors",
                  input.selected && "bg-indigo-50/30"
                )}>
                  <td className="p-4">
                    <input
                      type="checkbox"
                      checked={input.selected}
                      onChange={() => onToggleSelect(input.id)}
                      disabled={isProcessing}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                  </td>
                  <td className="p-4">
                    <span className="text-sm font-medium text-slate-700">{input.query}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-sm text-slate-500">{input.locationFilter || '-'}</span>
                  </td>
                  <td className="p-4">
                    <StatusBadge status={input.status} error={input.error} />
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => onRemove(input.id)}
                      disabled={isProcessing}
                      className="p-1 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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

const StatusBadge: React.FC<{ status: CompanyInput['status']; error?: string }> = ({ status, error }) => {
  switch (status) {
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium">
          <CheckCircle2 className="w-3 h-3" /> Completato
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
          <Loader2 className="w-3 h-3 animate-spin" /> In corso
        </span>
      );
    case 'error':
      return (
        <span 
          title={error}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-medium cursor-help"
        >
          <AlertCircle className="w-3 h-3" /> Errore
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
          <Clock className="w-3 h-3" /> In attesa
        </span>
      );
  }
};
