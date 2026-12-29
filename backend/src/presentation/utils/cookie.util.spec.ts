import { extractCookie } from './cookie.util';

describe('extractCookie', () => {
  it('returns undefined when header is missing or cookie absent', () => {
    expect(extractCookie(undefined, 'mersal_refresh_token')).toBeUndefined();
    expect(extractCookie('other=value', 'mersal_refresh_token')).toBeUndefined();
  });

  it('extracts and decodes matching cookie value', () => {
    const header = 'foo=bar; mersal_refresh_token=abc%2F123%3D%3D; baz=qux';
    expect(extractCookie(header, 'mersal_refresh_token')).toBe('abc/123==');
  });
});
