import { describe, expect, it } from 'vitest';
import {
  classifyImageSource,
  parseDataUrl,
} from '../../../src/infrastructure/images/image-source';

describe('classifyImageSource', () => {
  it('recognizes data URLs', () => {
    expect(classifyImageSource(' data:image/png;base64,AA== ')).toEqual({
      type: 'dataUrl',
      url: 'data:image/png;base64,AA==',
    });
  });

  it('recognizes http and https URLs', () => {
    expect(classifyImageSource('HTTPS://host/a.png')).toEqual({
      type: 'remote',
      url: 'HTTPS://host/a.png',
    });
    expect(classifyImageSource('http://host/a.png').type).toBe('remote');
  });

  it('turns protocol-relative URLs into https', () => {
    expect(classifyImageSource('//cdn.host/a.png')).toEqual({
      type: 'remote',
      url: 'https://cdn.host/a.png',
    });
  });

  it('treats everything else as a local path without query or fragment', () => {
    expect(classifyImageSource('./img/my%20photo.png?raw#top')).toEqual({
      type: 'local',
      path: './img/my photo.png',
    });
    expect(classifyImageSource('file:///C:/docs/a.png')).toEqual({
      type: 'local',
      path: '/C:/docs/a.png',
    });
  });

  it('keeps a path whose percent-encoding is malformed', () => {
    expect(classifyImageSource('img/100%.png')).toEqual({
      type: 'local',
      path: 'img/100%.png',
    });
  });
});

describe('parseDataUrl', () => {
  it('decodes base64 payloads', () => {
    expect(parseDataUrl('data:image/png;base64,AQID')).toEqual({
      mimeType: 'image/png',
      data: new Uint8Array([1, 2, 3]),
    });
  });

  it('decodes percent-encoded text payloads', () => {
    const parsed = parseDataUrl(
      'data:image/svg+xml;charset=utf-8,%3Csvg%3E%C3%A1%3C/svg%3E',
    );

    expect(parsed?.mimeType).toBe('image/svg+xml');
    expect(new TextDecoder().decode(parsed?.data)).toBe('<svg>á</svg>');
  });

  it('defaults the media type to text/plain', () => {
    expect(parseDataUrl('data:;base64,AQID')?.mimeType).toBe('text/plain');
    expect(parseDataUrl('data:,abc')?.mimeType).toBe('text/plain');
  });

  it('rejects malformed data URLs', () => {
    expect(parseDataUrl('data:image/png;base64')).toBeUndefined();
    expect(parseDataUrl('data:image/png;base64,***')).toBeUndefined();
    expect(parseDataUrl('data:text/plain,%E0%A4%A')).toBeUndefined();
  });
});
