import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichBildarchiv } from '@/lib/enrich';
import type { EnrichedBildarchiv } from '@/types/enriched';
import type { KameraVerwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { KameraVerwaltungDialog } from '@/components/dialogs/KameraVerwaltungDialog';
import { BildarchivDialog } from '@/components/dialogs/BildarchivDialog';
import {
  IconAlertCircle,
  IconTool,
  IconRefresh,
  IconCheck,
  IconCamera,
  IconPhoto,
  IconPlus,
  IconPencil,
  IconTrash,
  IconMapPin,
  IconClock,
  IconCircleCheck,
  IconCircleX,
  IconX,
  IconChevronLeft,
  IconChevronRight,
  IconFilter,
  IconStar,
} from '@tabler/icons-react';

const APPGROUP_ID = '69d8fdbb4fa42f8cd3452e19';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    kameraVerwaltung, bildarchiv,
    kameraVerwaltungMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedBildarchiv = enrichBildarchiv(bildarchiv, { kameraVerwaltungMap });

  // State — all hooks before any early returns
  const [selectedKameraId, setSelectedKameraId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [qualityFilter, setQualityFilter] = useState<string | null>(null);

  // Camera dialog state
  const [kameraDialogOpen, setKameraDialogOpen] = useState(false);
  const [editKamera, setEditKamera] = useState<KameraVerwaltung | null>(null);
  const [deleteKamera, setDeleteKamera] = useState<KameraVerwaltung | null>(null);

  // Bildarchiv dialog state
  const [bildDialogOpen, setBildDialogOpen] = useState(false);
  const [editBild, setEditBild] = useState<EnrichedBildarchiv | null>(null);
  const [deleteBild, setDeleteBild] = useState<EnrichedBildarchiv | null>(null);

  // Derived data
  const activeKameras = useMemo(() => kameraVerwaltung.filter(k => k.fields.aktiv), [kameraVerwaltung]);

  const filteredBilder = useMemo(() => {
    let result = enrichedBildarchiv;
    if (selectedKameraId) {
      result = result.filter(b => {
        const url = b.fields.kamera;
        if (!url) return false;
        return url.includes(selectedKameraId);
      });
    }
    if (qualityFilter) {
      result = result.filter(b => b.fields.bildqualitaet?.key === qualityFilter);
    }
    return result.sort((a, b) => {
      const ta = a.fields.aufnahmezeitpunkt ?? '';
      const tb = b.fields.aufnahmezeitpunkt ?? '';
      return tb.localeCompare(ta);
    });
  }, [enrichedBildarchiv, selectedKameraId, qualityFilter]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const totalBilder = bildarchiv.length;
  const guteBilder = bildarchiv.filter(b => b.fields.bildqualitaet?.key === 'gut').length;
  const selectedKamera = selectedKameraId ? kameraVerwaltungMap.get(selectedKameraId) ?? null : null;

  const handleDeleteKamera = async () => {
    if (!deleteKamera) return;
    await LivingAppsService.deleteKameraVerwaltungEntry(deleteKamera.record_id);
    setDeleteKamera(null);
    fetchAll();
  };

  const handleDeleteBild = async () => {
    if (!deleteBild) return;
    await LivingAppsService.deleteBildarchivEntry(deleteBild.record_id);
    setDeleteBild(null);
    fetchAll();
  };

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const prevImage = () => setLightboxIndex(i => i !== null && i > 0 ? i - 1 : i);
  const nextImage = () => setLightboxIndex(i => i !== null && i < filteredBilder.length - 1 ? i + 1 : i);

  return (
    <div className="space-y-6">
      {/* KPI-Leiste */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Kameras gesamt"
          value={String(kameraVerwaltung.length)}
          description={`${activeKameras.length} aktiv`}
          icon={<IconCamera size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Bilder im Archiv"
          value={String(totalBilder)}
          description="Aufnahmen gespeichert"
          icon={<IconPhoto size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Gute Qualität"
          value={String(guteBilder)}
          description={totalBilder > 0 ? `${Math.round((guteBilder / totalBilder) * 100)} %` : '—'}
          icon={<IconStar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Inaktive Kameras"
          value={String(kameraVerwaltung.filter(k => !k.fields.aktiv).length)}
          description="Nicht aktiv"
          icon={<IconCircleX size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Haupt-Workspace: Kamera-Seitenleiste + Bildergalerie */}
      <div className="flex flex-col lg:flex-row gap-4 min-h-0">
        {/* Kamera-Liste (links) */}
        <div className="lg:w-72 shrink-0">
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h2 className="font-semibold text-sm text-foreground">Kameras</h2>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => { setEditKamera(null); setKameraDialogOpen(true); }}
              >
                <IconPlus size={13} className="shrink-0" />
                Neu
              </Button>
            </div>

            {/* Alle-Filter */}
            <button
              onClick={() => setSelectedKameraId(null)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                selectedKameraId === null
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-foreground hover:bg-accent/50'
              }`}
            >
              <IconPhoto size={15} className="shrink-0 text-muted-foreground" />
              <span className="flex-1 text-left truncate">Alle Kameras</span>
              <span className="text-xs text-muted-foreground shrink-0">{totalBilder}</span>
            </button>

            {kameraVerwaltung.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 px-4 gap-2 text-center">
                <IconCamera size={32} className="text-muted-foreground" stroke={1.5} />
                <p className="text-sm text-muted-foreground">Noch keine Kameras</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {kameraVerwaltung.map(kamera => {
                  const kameraBilder = bildarchiv.filter(b => b.fields.kamera?.includes(kamera.record_id)).length;
                  const isSelected = selectedKameraId === kamera.record_id;
                  return (
                    <li key={kamera.record_id}>
                      <button
                        onClick={() => setSelectedKameraId(isSelected ? null : kamera.record_id)}
                        className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors ${
                          isSelected ? 'bg-primary/10' : 'hover:bg-accent/50'
                        }`}
                      >
                        <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${kamera.fields.aktiv ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                            {kamera.fields.kamera_name ?? 'Unbenannt'}
                          </p>
                          {kamera.fields.standort && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                              <IconMapPin size={11} className="shrink-0" />
                              {kamera.fields.standort}
                            </p>
                          )}
                          {kamera.fields.abrufintervall && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <IconClock size={11} className="shrink-0" />
                              {kamera.fields.abrufintervall.label}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">{kameraBilder}</span>
                      </button>
                      {/* Aktions-Buttons immer sichtbar */}
                      <div className="flex items-center gap-1 px-4 pb-2">
                        <button
                          onClick={() => { setEditKamera(kamera); setKameraDialogOpen(true); }}
                          className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                          title="Bearbeiten"
                        >
                          <IconPencil size={13} className="shrink-0" />
                        </button>
                        <button
                          onClick={() => setDeleteKamera(kamera)}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          title="Löschen"
                        >
                          <IconTrash size={13} className="shrink-0" />
                        </button>
                        {kamera.fields.aktiv ? (
                          <Badge variant="secondary" className="ml-auto text-xs py-0 h-5 bg-green-500/10 text-green-700">
                            <IconCircleCheck size={11} className="mr-1 shrink-0" />Aktiv
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="ml-auto text-xs py-0 h-5 text-muted-foreground">
                            <IconCircleX size={11} className="mr-1 shrink-0" />Inaktiv
                          </Badge>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Bildarchiv-Galerie (rechts) */}
        <div className="flex-1 min-w-0">
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            {/* Galerie-Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-semibold text-sm text-foreground truncate">
                  {selectedKamera ? selectedKamera.fields.kamera_name : 'Bildarchiv'}
                </h2>
                <span className="text-xs text-muted-foreground shrink-0">
                  {filteredBilder.length} Bilder
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Qualitätsfilter */}
                <div className="flex items-center gap-1">
                  <IconFilter size={13} className="text-muted-foreground shrink-0" />
                  {(['gut', 'mittel', 'schlecht'] as const).map(q => (
                    <button
                      key={q}
                      onClick={() => setQualityFilter(qualityFilter === q ? null : q)}
                      className={`text-xs px-2 py-1 rounded-lg transition-colors ${
                        qualityFilter === q
                          ? q === 'gut' ? 'bg-green-500/20 text-green-700 font-medium'
                            : q === 'mittel' ? 'bg-yellow-500/20 text-yellow-700 font-medium'
                            : 'bg-red-500/20 text-red-700 font-medium'
                          : 'hover:bg-accent/50 text-muted-foreground'
                      }`}
                    >
                      {q === 'gut' ? 'Gut' : q === 'mittel' ? 'Mittel' : 'Schlecht'}
                    </button>
                  ))}
                </div>
                <Button
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => { setEditBild(null); setBildDialogOpen(true); }}
                >
                  <IconPlus size={13} className="shrink-0" />
                  Bild hinzufügen
                </Button>
              </div>
            </div>

            {/* Galerie-Grid */}
            {filteredBilder.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <IconPhoto size={48} className="text-muted-foreground" stroke={1.5} />
                <p className="text-sm text-muted-foreground">
                  {qualityFilter ? 'Keine Bilder mit diesem Filter' : 'Noch keine Bilder vorhanden'}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setEditBild(null); setBildDialogOpen(true); }}
                >
                  <IconPlus size={14} className="mr-1 shrink-0" />
                  Erstes Bild hinzufügen
                </Button>
              </div>
            ) : (
              <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredBilder.map((bild, index) => (
                  <BildCard
                    key={bild.record_id}
                    bild={bild}
                    onView={() => openLightbox(index)}
                    onEdit={() => { setEditBild(bild); setBildDialogOpen(true); }}
                    onDelete={() => setDeleteBild(bild)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && filteredBilder[lightboxIndex] && (
        <Lightbox
          bild={filteredBilder[lightboxIndex]}
          index={lightboxIndex}
          total={filteredBilder.length}
          onClose={closeLightbox}
          onPrev={prevImage}
          onNext={nextImage}
        />
      )}

      {/* Kamera Dialog */}
      <KameraVerwaltungDialog
        open={kameraDialogOpen}
        onClose={() => { setKameraDialogOpen(false); setEditKamera(null); }}
        onSubmit={async (fields) => {
          if (editKamera) {
            await LivingAppsService.updateKameraVerwaltungEntry(editKamera.record_id, fields);
          } else {
            await LivingAppsService.createKameraVerwaltungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editKamera?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['KameraVerwaltung']}
      />

      {/* Bild Dialog */}
      <BildarchivDialog
        open={bildDialogOpen}
        onClose={() => { setBildDialogOpen(false); setEditBild(null); }}
        onSubmit={async (fields) => {
          if (editBild) {
            await LivingAppsService.updateBildarchivEntry(editBild.record_id, fields);
          } else {
            // Wenn eine Kamera ausgewählt ist, vorausfüllen
            await LivingAppsService.createBildarchivEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editBild?.fields ?? (
          selectedKameraId
            ? { kamera: createRecordUrl(APP_IDS.KAMERA_VERWALTUNG, selectedKameraId) }
            : undefined
        )}
        kamera_verwaltungList={kameraVerwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Bildarchiv']}
      />

      {/* Kamera löschen */}
      <ConfirmDialog
        open={!!deleteKamera}
        title="Kamera löschen"
        description={`"${deleteKamera?.fields.kamera_name ?? 'Diese Kamera'}" wirklich löschen? Alle verknüpften Bilder bleiben erhalten.`}
        onConfirm={handleDeleteKamera}
        onClose={() => setDeleteKamera(null)}
      />

      {/* Bild löschen */}
      <ConfirmDialog
        open={!!deleteBild}
        title="Bild löschen"
        description="Dieses Bild wirklich aus dem Archiv entfernen?"
        onConfirm={handleDeleteBild}
        onClose={() => setDeleteBild(null)}
      />
    </div>
  );
}

// --- Bild-Karte ---
function BildCard({
  bild,
  onView,
  onEdit,
  onDelete,
}: {
  bild: EnrichedBildarchiv;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const qualityColor =
    bild.fields.bildqualitaet?.key === 'gut' ? 'bg-green-500/80'
    : bild.fields.bildqualitaet?.key === 'mittel' ? 'bg-yellow-500/80'
    : bild.fields.bildqualitaet?.key === 'schlecht' ? 'bg-red-500/80'
    : 'bg-muted';

  return (
    <div className="group relative rounded-xl overflow-hidden border border-border bg-muted aspect-square flex flex-col">
      {/* Bild oder Platzhalter */}
      <button
        onClick={onView}
        className="flex-1 w-full overflow-hidden"
        title="Vollbild anzeigen"
      >
        {bild.fields.bild ? (
          <img
            src={bild.fields.bild}
            alt={bild.kameraName || 'Archivbild'}
            className="w-full h-full object-cover transition-transform duration-200 hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-accent/30">
            <IconPhoto size={32} className="text-muted-foreground" stroke={1.5} />
          </div>
        )}
      </button>

      {/* Qualitäts-Badge oben links */}
      {bild.fields.bildqualitaet && (
        <span className={`absolute top-2 left-2 w-2 h-2 rounded-full ${qualityColor}`} title={bild.fields.bildqualitaet.label} />
      )}

      {/* Aktions-Buttons unten — immer sichtbar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 flex items-end justify-between">
        <div className="min-w-0 flex-1">
          {bild.fields.aufnahmezeitpunkt && (
            <p className="text-xs text-white/80 truncate">{formatDate(bild.fields.aufnahmezeitpunkt)}</p>
          )}
          {bild.kameraName && (
            <p className="text-xs text-white/60 truncate">{bild.kameraName}</p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/40 text-white transition-colors"
            title="Bearbeiten"
          >
            <IconPencil size={12} className="shrink-0" />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg bg-white/20 hover:bg-red-500/80 text-white transition-colors"
            title="Löschen"
          >
            <IconTrash size={12} className="shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Lightbox ---
function Lightbox({
  bild,
  index,
  total,
  onClose,
  onPrev,
  onNext,
}: {
  bild: EnrichedBildarchiv;
  index: number;
  total: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="relative max-w-4xl w-full max-h-full flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3 text-white">
          <div className="min-w-0">
            <p className="font-medium text-sm truncate">{bild.kameraName || 'Archivbild'}</p>
            {bild.fields.aufnahmezeitpunkt && (
              <p className="text-xs text-white/60">{formatDate(bild.fields.aufnahmezeitpunkt)}</p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-4">
            <span className="text-xs text-white/60">{index + 1} / {total}</span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors"
            >
              <IconX size={16} className="shrink-0" />
            </button>
          </div>
        </div>

        {/* Bild */}
        <div className="relative flex-1 flex items-center justify-center overflow-hidden rounded-xl">
          {bild.fields.bild ? (
            <img
              src={bild.fields.bild}
              alt={bild.kameraName || 'Archivbild'}
              className="max-w-full max-h-[70vh] object-contain rounded-xl"
            />
          ) : (
            <div className="w-full h-64 flex items-center justify-center bg-white/5 rounded-xl">
              <IconPhoto size={64} className="text-white/30" stroke={1.5} />
            </div>
          )}

          {/* Navigations-Buttons */}
          {index > 0 && (
            <button
              onClick={onPrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
            >
              <IconChevronLeft size={20} className="shrink-0" />
            </button>
          )}
          {index < total - 1 && (
            <button
              onClick={onNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
            >
              <IconChevronRight size={20} className="shrink-0" />
            </button>
          )}
        </div>

        {/* Meta-Infos */}
        <div className="mt-3 flex flex-wrap gap-3 text-sm text-white/70">
          {bild.fields.bildqualitaet && (
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              bild.fields.bildqualitaet.key === 'gut' ? 'bg-green-500/30 text-green-300'
              : bild.fields.bildqualitaet.key === 'mittel' ? 'bg-yellow-500/30 text-yellow-300'
              : 'bg-red-500/30 text-red-300'
            }`}>
              {bild.fields.bildqualitaet.label}
            </span>
          )}
          {bild.fields.standort_info && (
            <span className="flex items-center gap-1 text-xs">
              <IconMapPin size={13} className="shrink-0" />
              {bild.fields.standort_info}
            </span>
          )}
          {bild.fields.notizen && (
            <span className="text-xs italic text-white/50">{bild.fields.notizen}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Skeleton ---
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <Skeleton className="lg:w-72 h-96 rounded-2xl" />
        <Skeleton className="flex-1 h-96 rounded-2xl" />
      </div>
    </div>
  );
}

// --- Fehler ---
function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
