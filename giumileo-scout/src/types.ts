/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CompanyInput {
  id: string;
  query: string;
  locationFilter?: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  selected: boolean;
  error?: string;
  retryCount: number;
}

export interface CompanyData {
  ragione_sociale_completa: string;
  partita_iva: string;
  codice_fiscale: string;
  forma_giuridica: string;
  stato_attivita: 'Attiva' | 'Sospesa' | 'In liquidazione' | 'In concordato' | 'Chiusa' | 'Cessata' | 'Fallita' | 'n/d';
  indirizzo: string;
  citta: string;
  provincia: string;
  regione: string;
  settore: string;
  sito_web: string;
  confidence_score: number;
  digital_maturity: string;
  growth_score: string;
  market_sentiment: string;
  tech_stack_prediction: string;
  note?: string;
}

export interface EnrichmentResult {
  id: string;
  inputQuery: string;
  data: CompanyData;
  timestamp: number;
}

export interface AppState {
  inputs: CompanyInput[];
  results: EnrichmentResult[];
  isProcessing: boolean;
  lastSaved: number;
}
