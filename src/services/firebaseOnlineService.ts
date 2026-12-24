import {
  doc,
  getDocFromServer,
  setDoc,
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import {
  OnlineCoinRequest,
  OnlineProfile,
  OnlineSupportTicket,
  OnlineWallet,
} from '../types/game';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore on boot per firebase-integration-rpc skill
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

/**
 * Mirrors authenticated Google user profile & wallet to Firestore adhering to firebase-blueprint.json
 */
export async function syncProfileAndWalletToFirestore(
  profile: OnlineProfile,
  wallet: OnlineWallet
) {
  if (!auth.currentUser || auth.currentUser.uid !== profile.uid) return;

  const profilePath = `profiles/${profile.uid}`;
  try {
    await setDoc(doc(db, 'profiles', profile.uid), {
      uid: profile.uid.slice(0, 128),
      playerId: profile.playerId.slice(0, 32),
      displayName: profile.displayName.slice(0, 60),
      avatarUrl: (profile.avatarUrl || '🐱').slice(0, 500),
      isOnline: Boolean(profile.isOnline),
      isSuspended: Boolean(profile.isSuspended),
      lastSeen: profile.lastSeen.slice(0, 64),
      createdAt: profile.createdAt.slice(0, 64),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  const privatePath = `users_private/${profile.uid}`;
  try {
    await setDoc(doc(db, 'users_private', profile.uid), {
      uid: profile.uid.slice(0, 128),
      email: (profile.email || 'user@example.com').slice(0, 160),
      createdAt: profile.createdAt.slice(0, 64),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  const walletPath = `wallets/${wallet.uid}`;
  try {
    await setDoc(doc(db, 'wallets', wallet.uid), {
      uid: wallet.uid.slice(0, 128),
      playerId: wallet.playerId.slice(0, 32),
      balance: Math.max(0, Number(wallet.balance)),
      totalWon: Math.max(0, Number(wallet.totalWon)),
      totalLost: Math.max(0, Number(wallet.totalLost)),
      roundsPlayed: Math.max(0, Number(wallet.roundsPlayed)),
      updatedAt: wallet.updatedAt.slice(0, 64),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, walletPath);
  }
}

export async function mirrorCoinRequestToFirestore(reqItem: OnlineCoinRequest) {
  if (!auth.currentUser || auth.currentUser.uid !== reqItem.uid) return;
  const path = `coin_requests/${reqItem.requestId}`;
  try {
    await setDoc(doc(db, 'coin_requests', reqItem.requestId), {
      requestId: reqItem.requestId.slice(0, 64),
      uid: reqItem.uid.slice(0, 128),
      playerId: reqItem.playerId.slice(0, 32),
      playerName: reqItem.playerName.slice(0, 60),
      amount: Number(reqItem.amount),
      note: reqItem.note.slice(0, 240),
      status: reqItem.status,
      adminReply: reqItem.adminReply.slice(0, 240),
      createdAt: reqItem.createdAt.slice(0, 64),
      updatedAt: reqItem.updatedAt.slice(0, 64),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function mirrorSupportTicketToFirestore(
  ticket: OnlineSupportTicket
) {
  if (!auth.currentUser || auth.currentUser.uid !== ticket.uid) return;
  const path = `support_tickets/${ticket.ticketId}`;
  try {
    await setDoc(doc(db, 'support_tickets', ticket.ticketId), {
      ticketId: ticket.ticketId.slice(0, 64),
      uid: ticket.uid.slice(0, 128),
      playerId: ticket.playerId.slice(0, 32),
      playerName: ticket.playerName.slice(0, 60),
      category: ticket.category.slice(0, 60),
      subject: ticket.subject.slice(0, 120),
      details: ticket.details.slice(0, 1000),
      attachmentUrl: ticket.attachmentUrl.slice(0, 800),
      status: ticket.status,
      adminReply: '',
      createdAt: ticket.createdAt.slice(0, 64),
      updatedAt: ticket.updatedAt.slice(0, 64),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Syncs the player's extended loyalty and progress state to Firestore.
 */
export async function syncLoyaltyToFirestore(
  uid: string,
  loyaltyState: any,
  jarCoins: number,
  totalBetVolume: number,
  vipCoinsCharged: number,
  claimedLevelMinIds: number[]
) {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `player_loyalty/${uid}`;
  try {
    await setDoc(doc(db, 'player_loyalty', uid), {
      uid: uid.slice(0, 128),
      loyaltyState,
      jarCoins: Number(jarCoins),
      totalBetVolume: Number(totalBetVolume),
      vipCoinsCharged: Number(vipCoinsCharged),
      claimedLevelMinIds: claimedLevelMinIds || [],
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
