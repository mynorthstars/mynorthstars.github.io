// Ventures page media. Paste a YouTube or Vimeo URL (or a direct MP4/WebM
// link) and it plays on the page – nothing renders while the list is empty.
//
// Example:
//   { title: 'من ورق إلى تشغيل', url: 'https://www.youtube.com/watch?v=XXXXXXXXXXX' }

export interface VenturesVideo {
  /** Arabic title (translated through the dictionary). */
  title: string;
  /** YouTube/Vimeo URL or a direct video file link. */
  url: string;
  /** Optional poster image (recommended for Vimeo and direct files). */
  poster?: string;
}

export const VENTURES_VIDEOS: VenturesVideo[] = [];
