import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { CompanyData } from "../types";

const MODEL_NAME = "gemini-3-flash-preview";

export class AIService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("AI_CONFIG_MISSING");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async enrichCompany(query: string, locationFilter?: string): Promise<CompanyData> {
    const prompt = `
      Cerca e arricchisci i dati dell'azienda italiana basandoti sulla seguente query: "${query}"
      ${locationFilter ? `Filtra per sede legale: ${locationFilter}` : ""}
      
      Usa Google Search per trovare informazioni ufficiali e aggiornate.
      Restituisci SEMPRE un JSON strutturato.
      Se un dato non è disponibile o non è certo, inserisci rigorosamente "n/d".
      Non inventare dati. Niente allucinazioni.
      
      Campi richiesti:
      - ragione_sociale_completa: Ragione sociale ufficiale
      - partita_iva: P.IVA (11 cifre)
      - codice_fiscale: C.F. (16 caratteri o 11 cifre)
      - forma_giuridica: es. S.r.l., S.p.A., ecc.
      - stato_attivita: Uno tra [Attiva, Sospesa, In liquidazione, In concordato, Chiusa, Cessata, Fallita, n/d]
      - indirizzo: Indirizzo completo senza città
      - citta: Comune
      - provincia: Sigla provincia (2 caratteri)
      - regione: Regione
      - settore: Settore merceologico
      - sito_web: URL sito web ufficiale
      - confidence_score: Valore numerico da 0 a 100 che indica l'affidabilità del matching
      - digital_maturity: Descrizione breve della maturità digitale
      - growth_score: Descrizione breve del potenziale di crescita
      - market_sentiment: Sentiment del mercato (positivo, neutro, negativo, n/d)
      - tech_stack_prediction: Tecnologie probabilmente usate
      - note: Eventuali note sul matching o ambiguità risolte
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_NAME,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ragione_sociale_completa: { type: Type.STRING },
              partita_iva: { type: Type.STRING },
              codice_fiscale: { type: Type.STRING },
              forma_giuridica: { type: Type.STRING },
              stato_attivita: { type: Type.STRING },
              indirizzo: { type: Type.STRING },
              citta: { type: Type.STRING },
              provincia: { type: Type.STRING },
              regione: { type: Type.STRING },
              settore: { type: Type.STRING },
              sito_web: { type: Type.STRING },
              confidence_score: { type: Type.NUMBER },
              digital_maturity: { type: Type.STRING },
              growth_score: { type: Type.STRING },
              market_sentiment: { type: Type.STRING },
              tech_stack_prediction: { type: Type.STRING },
              note: { type: Type.STRING },
            },
            required: [
              "ragione_sociale_completa",
              "partita_iva",
              "codice_fiscale",
              "forma_giuridica",
              "stato_attivita",
              "indirizzo",
              "citta",
              "provincia",
              "regione",
              "settore",
              "sito_web",
              "confidence_score",
              "digital_maturity",
              "growth_score",
              "market_sentiment",
              "tech_stack_prediction"
            ]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from AI");
      
      const data = JSON.parse(text) as CompanyData;
      
      // Post-processing to ensure "n/d" consistency
      Object.keys(data).forEach(key => {
        const k = key as keyof CompanyData;
        if (data[k] === null || data[k] === undefined || data[k] === "") {
          (data as any)[k] = "n/d";
        }
      });

      return data;
    } catch (error: any) {
      console.error("AI Service Error:", error);
      if (error.message?.includes("RESOURCE_EXHAUSTED")) {
        throw new Error("RATE_LIMIT_EXCEEDED");
      }
      throw error;
    }
  }
}
