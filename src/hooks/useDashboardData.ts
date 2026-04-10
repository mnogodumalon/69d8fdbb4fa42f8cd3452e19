import { useState, useEffect, useMemo, useCallback } from 'react';
import type { KameraVerwaltung, Bildarchiv } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kameraVerwaltung, setKameraVerwaltung] = useState<KameraVerwaltung[]>([]);
  const [bildarchiv, setBildarchiv] = useState<Bildarchiv[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kameraVerwaltungData, bildarchivData] = await Promise.all([
        LivingAppsService.getKameraVerwaltung(),
        LivingAppsService.getBildarchiv(),
      ]);
      setKameraVerwaltung(kameraVerwaltungData);
      setBildarchiv(bildarchivData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kameraVerwaltungData, bildarchivData] = await Promise.all([
          LivingAppsService.getKameraVerwaltung(),
          LivingAppsService.getBildarchiv(),
        ]);
        setKameraVerwaltung(kameraVerwaltungData);
        setBildarchiv(bildarchivData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kameraVerwaltungMap = useMemo(() => {
    const m = new Map<string, KameraVerwaltung>();
    kameraVerwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kameraVerwaltung]);

  return { kameraVerwaltung, setKameraVerwaltung, bildarchiv, setBildarchiv, loading, error, fetchAll, kameraVerwaltungMap };
}