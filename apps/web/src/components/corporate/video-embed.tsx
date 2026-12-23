'use client';

import { useState } from 'react';

import { Play } from 'lucide-react';

type ParsedVideo =
  | { kind: 'youtube'; id: string }
  | { kind: 'vimeo'; id: string }
  | { kind: 'drive'; id: string }
  | { kind: 'file'; url: string };

/** Recognises YouTube, Vimeo, Google Drive and direct video-file links. */
export function parseVideoUrl(value: string): ParsedVideo | null {
  const url = String(value || '').trim();
  if (!url) return null;
  const youtube = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (youtube) return { kind: 'youtube', id: youtube[1] as string };
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return { kind: 'vimeo', id: vimeo[1] as string };
  const drive = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]{10,})/);
  if (drive) return { kind: 'drive', id: drive[1] as string };
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) return { kind: 'file', url };
  return null;
}

/**
 * Lazy video player: a poster with a play button, the real player only after
 * a click (no third-party request before the visitor asks for it). YouTube
 * uses the privacy-friendly no-cookie host.
 */
export function VideoEmbed({
  url,
  title,
  poster
}: {
  url: string;
  title: string;
  poster?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const parsed = parseVideoUrl(url);
  if (!parsed) return null;

  if (parsed.kind === 'file') {
    return (
      <video controls preload="metadata" poster={poster} className="w-full rounded-2xl">
        <source src={parsed.url} />
        {title}
      </video>
    );
  }

  if (playing) {
    const src =
      parsed.kind === 'youtube'
        ? 'https://www.youtube-nocookie.com/embed/' + parsed.id + '?autoplay=1&rel=0'
        : parsed.kind === 'vimeo'
          ? 'https://player.vimeo.com/video/' + parsed.id + '?autoplay=1'
          : 'https://drive.google.com/file/d/' + parsed.id + '/preview';
    return (
      <div className="aspect-video overflow-hidden rounded-2xl bg-black">
        <iframe
          src={src}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  const thumbnail =
    parsed.kind === 'youtube' ? 'https://i.ytimg.com/vi/' + parsed.id + '/hqdefault.jpg' : poster;
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={title}
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-emerald-100 bg-ocean-800"
    >
      {thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
        <img
          src={thumbnail}
          alt=""
          className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
        />
      ) : null}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-emerald-700 shadow-lg transition-transform group-hover:scale-110">
          <Play className="ms-1 h-7 w-7 fill-current" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
