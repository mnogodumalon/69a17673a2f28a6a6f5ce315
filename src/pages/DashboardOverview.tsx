import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { ArtikelEinstellen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatCurrency, displayLookup, lookupKey } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArtikelEinstellenDialog } from '@/components/dialogs/ArtikelEinstellenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import {
  AlertCircle,
  Plus,
  Search,
  Tag,
  ShoppingBag,
  Euro,
  Pencil,
  Trash2,
  MapPin,
  Phone,
  Mail,
  Filter,
  Package,
} from 'lucide-react';

const KATEGORIE_LABELS: Record<string, string> = {
  moebel: 'Möbel',
  elektronik: 'Elektronik',
  kleidung: 'Kleidung',
  buecher_medien: 'Bücher & Medien',
  spielzeug_spiele: 'Spielzeug & Spiele',
  haushalt_deko: 'Haushalt & Deko',
  sport_freizeit: 'Sport & Freizeit',
  sonstiges: 'Sonstiges',
};

const ZUSTAND_LABELS: Record<string, string> = {
  neu: 'Neu',
  wie_neu: 'Wie neu',
  sehr_gut: 'Sehr gut',
  gut: 'Gut',
  akzeptabel: 'Akzeptabel',
};

const ZUSTAND_COLORS: Record<string, string> = {
  neu: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  wie_neu: 'bg-teal-100 text-teal-800 border-teal-200',
  sehr_gut: 'bg-blue-100 text-blue-800 border-blue-200',
  gut: 'bg-amber-100 text-amber-800 border-amber-200',
  akzeptabel: 'bg-orange-100 text-orange-800 border-orange-200',
};

const KATEGORIE_ICONS: Record<string, string> = {
  moebel: '🛋️',
  elektronik: '📱',
  kleidung: '👗',
  buecher_medien: '📚',
  spielzeug_spiele: '🎲',
  haushalt_deko: '🏠',
  sport_freizeit: '⚽',
  sonstiges: '📦',
};

export default function DashboardOverview() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<ArtikelEinstellen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArtikelEinstellen | null>(null);
  const [search, setSearch] = useState('');
  const [filterKategorie, setFilterKategorie] = useState<string>('all');
  const [filterZustand, setFilterZustand] = useState<string>('all');
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const { artikelEinstellen, loading, error, fetchAll } = useDashboardData();

  const filtered = useMemo(() => {
    return artikelEinstellen.filter((a) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        (a.fields.artikelname ?? '').toLowerCase().includes(q) ||
        (a.fields.beschreibung ?? '').toLowerCase().includes(q) ||
        (a.fields.vorname ?? '').toLowerCase().includes(q) ||
        (a.fields.nachname ?? '').toLowerCase().includes(q);
      const kat = lookupKey(a.fields.kategorie) ?? a.fields.kategorie ?? '';
      const zust = lookupKey(a.fields.zustand) ?? a.fields.zustand ?? '';
      const matchKat = filterKategorie === 'all' || kat === filterKategorie;
      const matchZust = filterZustand === 'all' || zust === filterZustand;
      return matchSearch && matchKat && matchZust;
    });
  }, [artikelEinstellen, search, filterKategorie, filterZustand]);

  const stats = useMemo(() => {
    const total = artikelEinstellen.length;
    const totalValue = artikelEinstellen.reduce((s, a) => s + (a.fields.preis ?? 0), 0);
    const categories = new Set(artikelEinstellen.map((a) => lookupKey(a.fields.kategorie) ?? '')).size;
    const neuArtikel = artikelEinstellen.filter((a) => {
      const z = lookupKey(a.fields.zustand) ?? '';
      return z === 'neu' || z === 'wie_neu';
    }).length;
    return { total, totalValue, categories, neuArtikel };
  }, [artikelEinstellen]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteArtikelEinstellenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  }, [deleteTarget, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const kategorien = Object.keys(KATEGORIE_LABELS);
  const zustaende = Object.keys(ZUSTAND_LABELS);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Flohmarkt</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {stats.total} {stats.total === 1 ? 'Artikel' : 'Artikel'} eingestellt
          </p>
        </div>
        <Button
          onClick={() => { setEditRecord(null); setDialogOpen(true); }}
          className="gap-2 shrink-0"
        >
          <Plus size={16} />
          Artikel einstellen
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Artikel gesamt"
          value={String(stats.total)}
          description="Eingestellte Angebote"
          icon={<ShoppingBag size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Gesamtwert"
          value={formatCurrency(stats.totalValue)}
          description="Aller Artikel"
          icon={<Euro size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kategorien"
          value={String(stats.categories)}
          description="Verschiedene"
          icon={<Tag size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Neu / Wie neu"
          value={String(stats.neuArtikel)}
          description="Top-Zustand"
          icon={<Package size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Artikel suchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <Filter size={14} className="text-muted-foreground shrink-0" />
            <select
              value={filterKategorie}
              onChange={(e) => setFilterKategorie(e.target.value)}
              className="text-sm border border-input rounded-lg px-2.5 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">Alle Kategorien</option>
              {kategorien.map((k) => (
                <option key={k} value={k}>{KATEGORIE_LABELS[k]}</option>
              ))}
            </select>
          </div>
          <select
            value={filterZustand}
            onChange={(e) => setFilterZustand(e.target.value)}
            className="text-sm border border-input rounded-lg px-2.5 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring shrink-0"
          >
            <option value="all">Alle Zustände</option>
            {zustaende.map((z) => (
              <option key={z} value={z}>{ZUSTAND_LABELS[z]}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Category quick-filter chips */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilterKategorie('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
            filterKategorie === 'all'
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
          }`}
        >
          Alle
        </button>
        {kategorien.map((k) => {
          const count = artikelEinstellen.filter((a) => {
            const kat = lookupKey(a.fields.kategorie) ?? a.fields.kategorie ?? '';
            return kat === k;
          }).length;
          if (count === 0) return null;
          return (
            <button
              key={k}
              onClick={() => setFilterKategorie(filterKategorie === k ? 'all' : k)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border gap-1.5 inline-flex items-center ${
                filterKategorie === k
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
              }`}
            >
              <span>{KATEGORIE_ICONS[k]}</span>
              {KATEGORIE_LABELS[k]}
              <span className="opacity-60">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Article Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-3xl">
            🛍️
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-1">Keine Artikel gefunden</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              {artikelEinstellen.length === 0
                ? 'Stelle deinen ersten Artikel ein!'
                : 'Passe die Filter an oder suche nach einem anderen Begriff.'}
            </p>
          </div>
          {artikelEinstellen.length === 0 && (
            <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} className="gap-2">
              <Plus size={16} />
              Ersten Artikel einstellen
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((artikel) => {
            const zustandKey = (lookupKey(artikel.fields.zustand) ?? artikel.fields.zustand ?? '') as string;
            const kategorieKey = (lookupKey(artikel.fields.kategorie) ?? artikel.fields.kategorie ?? '') as string;
            const zustandLabel = ZUSTAND_LABELS[zustandKey] ?? displayLookup(artikel.fields.zustand);
            const kategorieLabel = KATEGORIE_LABELS[kategorieKey] ?? displayLookup(artikel.fields.kategorie);
            const kategorieIcon = KATEGORIE_ICONS[kategorieKey] ?? '📦';
            const zustandColor = ZUSTAND_COLORS[zustandKey] ?? 'bg-gray-100 text-gray-700 border-gray-200';
            const isExpanded = expandedCard === artikel.record_id;
            const standort = artikel.fields.standort as any;
            const standortInfo = standort?.info ?? null;

            return (
              <div
                key={artikel.record_id}
                className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-md hover:border-primary/30 transition-all duration-200 flex flex-col"
              >
                {/* Photo or placeholder */}
                <div
                  className="relative w-full aspect-square bg-muted cursor-pointer overflow-hidden"
                  onClick={() => setExpandedCard(isExpanded ? null : artikel.record_id)}
                >
                  {artikel.fields.foto ? (
                    <img
                      src={artikel.fields.foto}
                      alt={artikel.fields.artikelname ?? 'Artikel'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl opacity-30">
                      {kategorieIcon}
                    </div>
                  )}
                  {/* Kategorie badge */}
                  <div className="absolute top-2 left-2">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-black/60 text-white backdrop-blur-sm">
                      <span>{kategorieIcon}</span>
                      {kategorieLabel !== '—' ? kategorieLabel : ''}
                    </span>
                  </div>
                  {/* Actions overlay */}
                  <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditRecord(artikel);
                        setDialogOpen(true);
                      }}
                      className="w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-foreground hover:bg-white shadow-sm transition-colors"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(artikel);
                      }}
                      className="w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-destructive hover:bg-white shadow-sm transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  {/* Price tag */}
                  {artikel.fields.preis != null && (
                    <div className="absolute bottom-2 right-2">
                      <span className="inline-block px-2.5 py-1 rounded-full text-sm font-bold bg-primary text-primary-foreground shadow">
                        {formatCurrency(artikel.fields.preis)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Card content */}
                <div className="p-3 flex flex-col gap-2 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-foreground text-sm leading-snug line-clamp-2 flex-1">
                      {artikel.fields.artikelname ?? '(Kein Name)'}
                    </h3>
                    {zustandKey && (
                      <span className={`inline-block shrink-0 px-2 py-0.5 rounded-full text-xs font-medium border ${zustandColor}`}>
                        {zustandLabel}
                      </span>
                    )}
                  </div>

                  {artikel.fields.beschreibung && (
                    <p className={`text-xs text-muted-foreground leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                      {artikel.fields.beschreibung}
                    </p>
                  )}

                  {isExpanded && (
                    <div className="space-y-1.5 pt-1 border-t border-border">
                      {(artikel.fields.vorname || artikel.fields.nachname) && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-bold shrink-0">
                            {(artikel.fields.vorname?.[0] ?? '') + (artikel.fields.nachname?.[0] ?? '')}
                          </span>
                          {[artikel.fields.vorname, artikel.fields.nachname].filter(Boolean).join(' ')}
                        </div>
                      )}
                      {artikel.fields.telefon && (
                        <a href={`tel:${artikel.fields.telefon}`} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors">
                          <Phone size={11} />
                          {artikel.fields.telefon}
                        </a>
                      )}
                      {artikel.fields.email && (
                        <a href={`mailto:${artikel.fields.email}`} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors truncate">
                          <Mail size={11} />
                          <span className="truncate">{artikel.fields.email}</span>
                        </a>
                      )}
                      {standortInfo && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin size={11} className="shrink-0" />
                          <span className="truncate">{standortInfo}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer with seller name or expand toggle */}
                  <div className="mt-auto pt-1 flex items-center justify-between">
                    {!isExpanded && (artikel.fields.vorname || artikel.fields.nachname) && (
                      <span className="text-xs text-muted-foreground truncate">
                        {[artikel.fields.vorname, artikel.fields.nachname].filter(Boolean).join(' ')}
                      </span>
                    )}
                    {!isExpanded && standortInfo && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground ml-auto">
                        <MapPin size={10} />
                        <span className="truncate max-w-[100px]">{standortInfo.split(',')[0]}</span>
                      </div>
                    )}
                    <button
                      onClick={() => setExpandedCard(isExpanded ? null : artikel.record_id)}
                      className="text-xs text-primary hover:underline ml-auto shrink-0"
                    >
                      {isExpanded ? 'Weniger' : 'Details'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Add new card */}
          <button
            onClick={() => { setEditRecord(null); setDialogOpen(true); }}
            className="border-2 border-dashed border-border rounded-2xl aspect-[3/4] min-h-[240px] flex flex-col items-center justify-center gap-3 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors group"
          >
            <div className="w-12 h-12 rounded-2xl bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
              <Plus size={22} />
            </div>
            <span className="text-sm font-medium">Artikel einstellen</span>
          </button>
        </div>
      )}

      {/* Dialogs */}
      <ArtikelEinstellenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateArtikelEinstellenEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createArtikelEinstellenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['ArtikelEinstellen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Artikel löschen"
        description={`"${deleteTarget?.fields.artikelname ?? 'Dieser Artikel'}" wirklich löschen?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
