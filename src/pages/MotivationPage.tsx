import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Heart, Copy, Quote } from 'lucide-react';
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

  if (loading) return null;

  return (
    <div>
      <PageHeader title="Daily Reminder" subtitle="A ayah, hadith or dua for today." />

      {featured ? (
        <Card className="mb-8 border-noor-gold/30 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-noor-gold/10">
            <Quote className="h-5 w-5 text-noor-gold" />
          </div>
          {featured.arabic && (
            <p className="mb-4 font-arabic text-2xl leading-loose text-noor-gold-light" dir="rtl">
              {featured.arabic}
            </p>
          )}
          {featured.transliteration && (
            <p className="mb-3 text-sm italic text-noor-ink-secondary">{featured.transliteration}</p>
          )}
          <p className="mx-auto max-w-lg text-base leading-relaxed text-noor-ink-primary">
            {featured.translation}
          </p>
          <p className="mt-3 text-xs font-medium text-noor-ink-secondary">— {featured.source}</p>
          <div className="mt-5 flex justify-center gap-3">
            <Button size="sm" variant="outline" onClick={() => toggleFavourite(featured)}>
              <Heart className={`h-4 w-4 ${favourites.has(featured.id) ? 'fill-noor-gold text-noor-gold' : ''}`} />
              {favourites.has(featured.id) ? 'Saved' : 'Save'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => copyText(featured)}>
              <Copy className="h-4 w-4" /> Copy
            </Button>
          </div>
        </Card>
      ) : (
        <EmptyState title="No content available" />
      )}

      <SectionTitle>Library</SectionTitle>
      <div className="space-y-3">
        {content.map((c) => (
          <Card key={c.id}>
            <div className="mb-2 flex items-center justify-between">
              <Badge tone={c.kind === 'ayah' ? 'gold' : c.kind === 'hadith' ? 'success' : 'neutral'}>
                {KIND_LABELS[c.kind]}
              </Badge>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleFavourite(c)}
                  className={favourites.has(c.id) ? 'text-noor-gold' : 'text-noor-ink-secondary/40 hover:text-noor-gold/60'}
                  aria-label="Favourite"
                >
                  <Heart className={`h-4 w-4 ${favourites.has(c.id) ? 'fill-noor-gold' : ''}`} />
                </button>
                <button
                  onClick={() => copyText(c)}
                  className="text-noor-ink-secondary/40 transition-colors hover:text-noor-ink-primary"
                  aria-label="Copy"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            {c.arabic && (
              <p className="mb-2 text-right font-arabic text-lg leading-loose text-noor-gold-light/90" dir="rtl">
                {c.arabic}
              </p>
            )}
            <p className="text-sm leading-relaxed text-noor-ink-primary">{c.translation}</p>
            <p className="mt-2 text-xs text-noor-ink-secondary">— {c.source}</p>
          </Card>
        ))}
      </div>

      {favourites.size > 0 && (
        <>
          <SectionTitle>Saved</SectionTitle>
          <div className="space-y-3">
            {content
              .filter((c) => favourites.has(c.id))
              .map((c) => (
                <Card key={`fav-${c.id}`}>
                  <p className="text-sm leading-relaxed text-noor-ink-primary">{c.translation}</p>
                  <p className="mt-1 text-xs text-noor-ink-secondary">— {c.source}</p>
                </Card>
              ))}
          </div>
        </>
      )}
    </div>
  );
}
