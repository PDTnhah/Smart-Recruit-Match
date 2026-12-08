import { lockRefusal } from '../account-lock.js';

describe('US-1.15: who ADMIN may lock', () => {
  const admin = { id: 2, role: 'ADMIN' };

  it('refuses locking oneself', () => {
    expect(lockRefusal(2, admin, [1, 2])).toBe('SELF');
  });

  it('refuses locking the last active ADMIN (an ADMIN locked meanwhile still holds a token)', () => {
    expect(lockRefusal(1, admin, [2])).toBe('LAST_ADMIN');
  });

  it('allows locking an ADMIN while another stays active, and any other role', () => {
    expect(lockRefusal(1, admin, [1, 2])).toBeNull();
    expect(lockRefusal(1, { id: 9, role: 'STUDENT' }, [1])).toBeNull();
    expect(lockRefusal(null, { id: 9, role: 'CENTER' }, [])).toBeNull();
  });
});
