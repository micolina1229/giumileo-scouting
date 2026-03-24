import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, CompanyInput, EnrichmentResult } from '../types';

const STORAGE_KEY = 'company_enrichment_session';

export function usePersistence() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved session", e);
      }
    }
    return {
      inputs: [],
      results: [],
      isProcessing: false,
      lastSaved: Date.now()
    };
  });

  const saveTimer = useRef<NodeJS.Timeout | null>(null);

  const saveToStorage = useCallback((newState: AppState) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...newState,
      lastSaved: Date.now()
    }));
  }, []);

  useEffect(() => {
    if (saveTimer.current) clearInterval(saveTimer.current);
    saveTimer.current = setInterval(() => {
      setState(prev => {
        saveToStorage(prev);
        return prev;
      });
    }, 30000);

    return () => {
      if (saveTimer.current) clearInterval(saveTimer.current);
    };
  }, [saveToStorage]);

  const updateState = useCallback((updates: Partial<AppState> | ((prev: AppState) => Partial<AppState>)) => {
    setState(prev => {
      const resolvedUpdates = typeof updates === 'function' ? updates(prev) : updates;
      return { ...prev, ...resolvedUpdates };
    });
  }, []);

  const resetSession = useCallback(() => {
    const newState = {
      inputs: [],
      results: [],
      isProcessing: false,
      lastSaved: Date.now()
    };
    setState(newState);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { state, updateState, resetSession, saveToStorage };
}
