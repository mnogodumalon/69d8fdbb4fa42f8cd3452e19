import type { EnrichedBildarchiv } from '@/types/enriched';
import type { Bildarchiv, KameraVerwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface BildarchivMaps {
  kameraVerwaltungMap: Map<string, KameraVerwaltung>;
}

export function enrichBildarchiv(
  bildarchiv: Bildarchiv[],
  maps: BildarchivMaps
): EnrichedBildarchiv[] {
  return bildarchiv.map(r => ({
    ...r,
    kameraName: resolveDisplay(r.fields.kamera, maps.kameraVerwaltungMap, 'kamera_name'),
  }));
}
