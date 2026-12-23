import { describe, expect, it } from 'vitest';

import { parseVideoUrl } from './video-embed';

describe('video urls', () => {
  it('recognises youtube, vimeo and direct files', () => {
    expect(parseVideoUrl('https://www.youtube.com/watch?v=abc123XYZ')).toEqual({
      kind: 'youtube',
      id: 'abc123XYZ'
    });
    expect(parseVideoUrl('https://youtu.be/abc123XYZ')).toEqual({
      kind: 'youtube',
      id: 'abc123XYZ'
    });
    expect(parseVideoUrl('https://vimeo.com/123456789')).toEqual({
      kind: 'vimeo',
      id: '123456789'
    });
    expect(parseVideoUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view')).toEqual({
      kind: 'drive',
      id: '1AbCdEfGhIjKlMn'
    });
    expect(parseVideoUrl('https://cdn.example/clip.mp4')).toEqual({
      kind: 'file',
      url: 'https://cdn.example/clip.mp4'
    });
    expect(parseVideoUrl('not a video')).toBeNull();
    expect(parseVideoUrl('')).toBeNull();
  });
});
