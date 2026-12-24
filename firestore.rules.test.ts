/**
 * Firestore Security Rules Verification Suite (Dirty Dozen Payloads)
 */
export interface DirtyPayloadTestCase {
  id: number;
  name: string;
  collection: string;
  docId: string;
  authUid: string | null;
  emailVerified: boolean;
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyPayloadTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Profile',
    collection: 'profiles',
    docId: 'user_1',
    authUid: 'user_1',
    emailVerified: true,
    payload: {
      uid: 'user_1',
      playerId: 'GC-12345678',
      displayName: 'Hacker',
      avatarUrl: 'https://example.com/a.png',
      isOnline: true,
      isSuspended: false,
      lastSeen: '2026-10-02',
      createdAt: '2026-10-02',
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Spoof',
    collection: 'profiles',
    docId: 'user_2',
    authUid: 'user_2',
    emailVerified: false,
    payload: {
      uid: 'user_2',
      playerId: 'GC-87654321',
      displayName: 'Spoofer',
      avatarUrl: '',
      isOnline: true,
      isSuspended: false,
      lastSeen: '2026-10-02',
      createdAt: '2026-10-02',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Approved Coin Request',
    collection: 'coin_requests',
    docId: 'req_1',
    authUid: 'user_1',
    emailVerified: true,
    payload: {
      requestId: 'req_1',
      uid: 'user_1',
      playerId: 'GC-12345678',
      playerName: 'Player',
      amount: 999999,
      note: 'Free coins',
      status: 'approved',
      adminReply: 'Auto approved',
      createdAt: '2026-10-02',
      updatedAt: '2026-10-02',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
