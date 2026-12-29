import { BcryptPasswordHasher } from './bcrypt-password-hasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher();

  it('hashes a password and verifies matches/mismatches', async () => {
    const hash = await hasher.hash('StrongPassword123');
    expect(hash).not.toBe('StrongPassword123');
    expect(await hasher.compare('StrongPassword123', hash)).toBe(true);
    expect(await hasher.compare('WrongPassword123', hash)).toBe(false);
  });
});
