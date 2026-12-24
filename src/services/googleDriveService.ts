import { onAuthStateChanged, signInWithPopup, User, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleAuthProvider as provider } from '../lib/firebase';
import { DriveSaveFileMetadata, PlayerSaveState } from '../types/game';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

// Ensure scopes are added to the singleton provider
SCOPES.forEach((scope) => provider.addScope(scope));

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the access token in memory ONLY (never in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Firebase Auth');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    if (error?.code === 'auth/popup-closed-by-user') {
      throw new Error('POPUPS_BLOCKED');
    }
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

/**
 * Lists Greedy Cat JSON save files created by this app in Google Drive.
 */
export async function listDriveSaveFiles(): Promise<DriveSaveFileMetadata[]> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const query = encodeURIComponent(
    "trashed = false and mimeType = 'application/json'"
  );
  const fields = encodeURIComponent(
    'files(id,name,modifiedTime,size,description)'
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=10`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    throw new Error('فشل في جلب ملفات الحفظ من Google Drive');
  }

  const data = await res.json();
  return (data.files || []) as DriveSaveFileMetadata[];
}

/**
 * Creates a brand-new JSON backup file in the user's Google Drive.
 */
export async function createDriveSaveFile(
  state: PlayerSaveState,
  label: string = 'حفظ تلقائي'
): Promise<DriveSaveFileMetadata> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const timestampStr = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const metadata = {
    name: `greedy_cat_save_${timestampStr}.json`,
    mimeType: 'application/json',
    description: `${label} | الرصيد: ${state.balance} Xcoins | الجولة: #${state.roundNumber}`,
  };

  const boundary = '-------GreedyCatDriveBoundary7MA4YWxkTrZu0gW';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(state, null, 2) +
    closeDelimiter;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size,description',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    throw new Error('تعذر إنشاء ملف الحفظ في Google Drive');
  }

  return (await res.json()) as DriveSaveFileMetadata;
}

/**
 * Updates/overwrites an existing save file in Google Drive.
 * MUST only be called after explicit user confirmation in UI.
 */
export async function overwriteDriveSaveFile(
  fileId: string,
  state: PlayerSaveState
): Promise<DriveSaveFileMetadata> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&fields=id,name,modifiedTime,size,description`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(state, null, 2),
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    throw new Error('تعذر تحديث ملف الحفظ في Google Drive');
  }

  return (await res.json()) as DriveSaveFileMetadata;
}

/**
 * Downloads and parses a saved game state from Google Drive.
 */
export async function downloadDriveSaveFile(
  fileId: string
): Promise<PlayerSaveState> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    throw new Error('تعذر تحميل بيانات الحفظ من Google Drive');
  }

  return (await res.json()) as PlayerSaveState;
}

/**
 * Deletes a save file from Google Drive.
 * MUST only be called after explicit user confirmation in UI.
 */
export async function deleteDriveSaveFile(fileId: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    throw new Error('تعذر حذف الملف من Google Drive');
  }
}
