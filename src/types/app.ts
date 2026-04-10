// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface KameraVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kamera_name?: string;
    standort?: string;
    kamera_url?: string;
    abrufintervall?: LookupValue;
    beschreibung?: string;
    aktiv?: boolean;
  };
}

export interface Bildarchiv {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kamera?: string; // applookup -> URL zu 'KameraVerwaltung' Record
    aufnahmezeitpunkt?: string; // Format: YYYY-MM-DD oder ISO String
    bild?: string;
    standort_info?: string;
    bildqualitaet?: LookupValue;
    notizen?: string;
  };
}

export const APP_IDS = {
  KAMERA_VERWALTUNG: '69d8fda4a073da2147ec6aad',
  BILDARCHIV: '69d8fda99d1fa40cd3fd3674',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kamera_verwaltung': {
    abrufintervall: [{ key: "jede_minute", label: "Jede Minute" }, { key: "alle_5_minuten", label: "Alle 5 Minuten" }, { key: "alle_15_minuten", label: "Alle 15 Minuten" }, { key: "alle_30_minuten", label: "Alle 30 Minuten" }, { key: "stuendlich", label: "Stündlich" }, { key: "taeglich", label: "Täglich" }],
  },
  'bildarchiv': {
    bildqualitaet: [{ key: "mittel", label: "Mittel" }, { key: "schlecht", label: "Schlecht" }, { key: "gut", label: "Gut" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kamera_verwaltung': {
    'kamera_name': 'string/text',
    'standort': 'string/text',
    'kamera_url': 'string/url',
    'abrufintervall': 'lookup/select',
    'beschreibung': 'string/textarea',
    'aktiv': 'bool',
  },
  'bildarchiv': {
    'kamera': 'applookup/select',
    'aufnahmezeitpunkt': 'date/datetimeminute',
    'bild': 'file',
    'standort_info': 'string/text',
    'bildqualitaet': 'lookup/radio',
    'notizen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKameraVerwaltung = StripLookup<KameraVerwaltung['fields']>;
export type CreateBildarchiv = StripLookup<Bildarchiv['fields']>;