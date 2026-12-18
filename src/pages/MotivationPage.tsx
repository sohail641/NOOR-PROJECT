import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Heart, Copy } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { handleSupabaseError } from '@/lib/errors';
import { useAuth } from '@/lib/auth';
import type { IslamicContent } from '@/lib/types';
import { Button, Card, PageHeader, SectionTitle, Badge, EmptyState } from '@/components/ui';

const KIND_LABELS: Record<IslamicContent['kind'], string> = {
  ayah: 'Quranic Ayah',
  hadith: 'Hadith',
  dua: 'Dua',
  reminder: 'Reminder',
  reflection: 'Reflection',
};

export function MotivationPage() {
  const { session } = useAuth();
  const [content, setContent] = useState<IslamicContent[]>([]);
  const [favourites, setFavourites] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<'all' | IslamicContent['kind']>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [contentRes, favRes] = await Promise.all([
        supabase.from('islamic_content').select('*').order('day_index'),
        supabase.from('user_favourites').select('content_id'),
      ]);
      if (contentRes.data) setContent(contentRes.data);
      if (favRes.data) setFavourites(new Set(favRes.data.map((f) => f.content_id)));
      setLoading(false);
    })();
  }, [session]);

  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000,
  );

  const featured = useMemo(() => {
    if (content.length === 0) return null;
    return content[dayOfYear % content.length];
  }, [content, dayOfYear]);

  async function toggleFavourite(c: IslamicContent) {
    if (favourites.has(c.id)) {
      const { error } = await supabase.from('user_favourites').delete().eq('content_id', c.id);
      if (error) return toast.error(handleSupabaseError(error, 'update favourites'));
      setFavourites((prev) => {
        const next = new Set(prev);
        next.delete(c.id);
        return next;
      });
    } else {
      const { error } = await supabase.from('user_favourites').insert({ content_id: c.id });
      if (error) return toast.error(handleSupabaseError(error, 'update favourites'));
      setFavourites((prev) => new Set(prev).add(c.id));
    }
  }

  function copyText(c: IslamicContent) {
    const text = c.arabic
      ? `${c.arabic}\n\n${c.translation}\n— ${c.source}`
      : `${c.translation}\n— ${c.source}`;
    navigator.clipboard.writeText(text).then(() => toast.success('Copied'));
  }

  const filteredContent = useMemo(
    () => (filter === 'all' ? content : content.filter((c) => c.kind === filter)),
    [content, filter],
  );

  if (loading) return null;

  const filterTabs: Array<{ id: 'all' | IslamicContent['kind']; label: string }> = [
    { id: 'all', label: 'For today' },
    { id: 'ayah', label: 'Quran' },
    { id: 'hadith', label: 'Hadith' },
    { id: 'dua', label: 'Duas' },
    { id: 'reflection', label: 'Reflections' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-noor-ink-secondary">
          Reflection / Daily Reading
        </p>
        <PageHeader
          title="Daily reminders"
          subtitle="Make a little time for reflection with sourced readings and personal prompts."
        />
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-noor-amber bg-noor-amber text-noor-ink-primary shadow-sm'
                  : 'border-noor-border bg-noor-card text-noor-ink-secondary hover:bg-noor-card-hover hover:text-noor-ink-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {featured ? (
        <Card className="border-noor-border bg-noor-surface p-6 sm:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-noor-ink-secondary">
              Today&apos;s feature / {KIND_LABELS[featured.kind]}
            </span>
            <Badge tone="gold">{featured.source}</Badge>
          </div>

          {featured.arabic && (
            <p className="mb-5 text-right font-arabic text-3xl leading-loose text-noor-ink-primary" dir="rtl">
              {featured.arabic}
            </p>
          )}
          {featured.transliteration && (
            <p className="mb-3 text-sm italic text-noor-ink-secondary">{featured.transliteration}</p>
          )}
          <p className="font-fraunces text-xl leading-relaxed text-noor-ink-primary sm:text-2xl">
            “{featured.translation}”
          </p>
          <p className="mt-3 text-xs font-medium text-noor-ink-secondary">— {featured.source}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="sm" variant={favourites.has(featured.id) ? 'outline' : 'gold'} onClick={() => toggleFavourite(featured)}>
              <Heart className={`h-4 w-4 ${favourites.has(featured.id) ? 'fill-noor-amber text-noor-amber' : ''}`} />
              {favourites.has(featured.id) ? 'Saved reminder' : 'Save reminder'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => copyText(featured)}>
              <Copy className="h-4 w-4" /> Copy
            </Button>
          </div>
        </Card>
      ) : (
        <EmptyState title="No content available" />
      )}

      <div>
        <SectionTitle>Library</SectionTitle>
        {filteredContent.length === 0 ? (
          <EmptyState title="No entries in this category" subtitle="Try selecting another filter above." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredContent.map((c) => (
              <Card key={c.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <Badge tone={c.kind === 'ayah' ? 'gold' : c.kind === 'hadith' ? 'success' : 'neutral'}>
                      {KIND_LABELS[c.kind]}
                    </Badge>
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleFavourite(c)}
                        className={favourites.has(c.id) ? 'text-noor-amber' : 'text-noor-ink-secondary/50 hover:text-noor-amber'}
                        aria-label="Favourite"
                      >
                        <Heart className={`h-4 w-4 ${favourites.has(c.id) ? 'fill-noor-amber' : ''}`} />
                      </button>
                      <button
                        onClick={() => copyText(c)}
                        className="text-noor-ink-secondary/50 transition-colors hover:text-noor-ink-primary"
                        aria-label="Copy"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {c.arabic && (
                    <p className="mb-3 text-right font-arabic text-xl leading-loose text-noor-ink-primary" dir="rtl">
                      {c.arabic}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed text-noor-ink-primary">{c.translation}</p>
                </div>
                <p className="mt-3 text-xs font-medium text-noor-ink-secondary">— {c.source}</p>
              </Card>
            ))}
          </div>
        )}
      </div>

      {favourites.size > 0 && (
        <div>
          <SectionTitle>Saved reminders</SectionTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {content
              .filter((c) => favourites.has(c.id))
              .map((c) => (
                <Card key={`fav-${c.id}`} className="p-5">
                  <p className="text-sm leading-relaxed text-noor-ink-primary">{c.translation}</p>
                  <p className="mt-2 text-xs font-medium text-noor-ink-secondary">— {c.source}</p>
                </Card>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
