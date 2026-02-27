// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface ArtikelEinstellen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    artikelname?: string;
    beschreibung?: string;
    preis?: number;
    zustand?: 'neu' | 'wie_neu' | 'sehr_gut' | 'gut' | 'akzeptabel';
    kategorie?: 'moebel' | 'elektronik' | 'kleidung' | 'buecher_medien' | 'spielzeug_spiele' | 'haushalt_deko' | 'sport_freizeit' | 'sonstiges';
    foto?: string;
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    standort?: string;
  };
}

export const APP_IDS = {
  ARTIKEL_EINSTELLEN: '69a17665d5a5923253f563c4',
} as const;

// Helper Types for creating new records
export type CreateArtikelEinstellen = ArtikelEinstellen['fields'];