import { deleteApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, type Auth } from 'firebase/auth';
import {
  deleteField,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type { FirebaseWebConfig, RoomData, SwipeDecision } from '../types';
import { generateRoomCode, normalizeRoomCode } from '../utils/deck';

interface FirebaseClient {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  configKey: string;
}

let activeClient: FirebaseClient | null = null;

function getConfigKey(cfg: FirebaseWebConfig): string {
  return `${cfg.projectId}:${cfg.appId}`;
}

export async function ensureFirebaseClient(
  config: FirebaseWebConfig,
): Promise<{ client: FirebaseClient; uid: string }> {
  const key = getConfigKey(config);

  if (!activeClient || activeClient.configKey !== key) {
    for (const existing of getApps()) {
      await deleteApp(existing);
    }
    const app = initializeApp(config, 'namnmatch');
    const auth = getAuth(app);
    const db = getFirestore(app);
    activeClient = { app, auth, db, configKey: key };
  }

  const uid = await ensureAnonymousUser(activeClient.auth);
  return { client: activeClient, uid };
}

function ensureAnonymousUser(auth: Auth): Promise<string> {
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser.uid);
  }
  return new Promise((resolve, reject) => {
    const unsub = onAuthStateChanged(
      auth,
      async (user) => {
        unsub();
        if (user) {
          resolve(user.uid);
          return;
        }
        try {
          const cred = await signInAnonymously(auth);
          resolve(cred.user.uid);
        } catch (err) {
          reject(err);
        }
      },
      (err) => {
        unsub();
        reject(err);
      },
    );
  });
}

export function formatFirebaseError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code.includes('admin-restricted-operation') || code.includes('operation-not-allowed')) {
    return 'Aktivera "Anonym inloggning" (Anonymous) under Authentication → Sign-in method i Firebase Console.';
  }
  if (code.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return 'Åtkomst nekad i Firestore. Kontrollera att du har publicerat säkerhetsreglerna från firestore.rules i Firebase Console.';
  }
  if (code.includes('unavailable') || msg.includes('offline')) {
    return 'Kunde inte nå Firestore just nu. Kontrollera internetuppkopplingen och att Firestore-databasen är skapad.';
  }
  return msg || 'Något gick fel vid anslutningen till Firebase.';
}

export async function createCoupleRoom(
  config: FirebaseWebConfig,
  displayName: string,
  initialSwipes: Record<string, SwipeDecision>,
): Promise<{ roomCode: string; uid: string }> {
  const { client, uid } = await ensureFirebaseClient(config);

  for (let attempt = 0; attempt < 5; attempt++) {
    const roomCode = generateRoomCode();
    const roomRef = doc(client.db, 'rooms', roomCode);
    try {
      const snap = await getDoc(roomRef);
      if (snap.exists()) continue;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      // A full 2-member room with this code denies getDoc; treat as a collision and retry
      if (code.includes('permission-denied')) continue;
      throw err;
    }

    const now = Date.now();
    await setDoc(roomRef, {
      code: roomCode,
      createdAt: now,
      memberUids: [uid],
      favorites: {},
      members: {
        [uid]: {
          uid,
          displayName: displayName.trim() || 'Partner 1',
          joinedAt: now,
          updatedAt: now,
          swipes: initialSwipes,
        },
      },
    });
    return { roomCode, uid };
  }

  throw new Error('Kunde inte skapa en ledig rumskod. Försök igen.');
}

export async function joinCoupleRoom(
  config: FirebaseWebConfig,
  rawRoomCode: string,
  displayName: string,
  initialSwipes: Record<string, SwipeDecision>,
): Promise<{ roomCode: string; uid: string }> {
  const roomCode = normalizeRoomCode(rawRoomCode);
  if (!roomCode) {
    throw new Error('Skriv in en giltig rumskod, t.ex. SOL-482.');
  }

  const { client, uid } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', roomCode);
  const snap = await getDoc(roomRef);

  if (!snap.exists()) {
    throw new Error(`Hittade inget parrum med koden ${roomCode}. Kontrollera koden och försök igen.`);
  }

  const data = snap.data() as RoomData & { memberUids?: string[] };
  const existingUids = Array.isArray(data.memberUids)
    ? data.memberUids
    : Object.keys(data.members ?? {});

  const alreadyMember = existingUids.includes(uid);
  if (!alreadyMember && existingUids.length >= 2) {
    throw new Error('Det här parrummet har redan två anslutna telefoner.');
  }

  const now = Date.now();
  const existingSwipes = data.members?.[uid]?.swipes ?? {};
  const mergedSwipes: Record<string, SwipeDecision> = {
    ...initialSwipes,
    ...existingSwipes,
  };

  const nextUids = alreadyMember ? existingUids : [...existingUids, uid];

  await updateDoc(roomRef, {
    memberUids: nextUids,
    [`members.${uid}`]: {
      uid,
      displayName: displayName.trim() || (nextUids.length === 1 ? 'Partner 1' : 'Partner 2'),
      joinedAt: data.members?.[uid]?.joinedAt ?? now,
      updatedAt: now,
      swipes: mergedSwipes,
    },
  });

  return { roomCode, uid };
}

export function subscribeToRoom(
  config: FirebaseWebConfig,
  roomCode: string,
  onData: (room: RoomData | null, uid: string) => void,
  onError: (message: string) => void,
): () => void {
  let active = true;
  let unsubscribe: Unsubscribe | null = null;

  ensureFirebaseClient(config)
    .then(({ client, uid }) => {
      if (!active) return;
      const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
      unsubscribe = onSnapshot(
        roomRef,
        (snap) => {
          if (!active) return;
          if (!snap.exists()) {
            onData(null, uid);
            return;
          }
          onData(snap.data() as RoomData, uid);
        },
        (err) => {
          if (!active) return;
          onError(formatFirebaseError(err));
        },
      );
    })
    .catch((err) => {
      if (!active) return;
      onError(formatFirebaseError(err));
    });

  return () => {
    active = false;
    unsubscribe?.();
  };
}

export async function recordRoomSwipe(
  config: FirebaseWebConfig,
  roomCode: string,
  nameId: string,
  decision: SwipeDecision,
): Promise<void> {
  const { client, uid } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  await updateDoc(roomRef, {
    [`members.${uid}.swipes.${nameId}`]: decision,
    [`members.${uid}.updatedAt`]: Date.now(),
  });
}

export async function removeRoomSwipe(
  config: FirebaseWebConfig,
  roomCode: string,
  nameId: string,
): Promise<void> {
  const { client, uid } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  await updateDoc(roomRef, {
    [`members.${uid}.swipes.${nameId}`]: deleteField(),
    [`members.${uid}.updatedAt`]: Date.now(),
  });
}

export async function toggleRoomFavorite(
  config: FirebaseWebConfig,
  roomCode: string,
  nameId: string,
  isFavorite: boolean,
): Promise<void> {
  const { client } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  await updateDoc(roomRef, {
    [`favorites.${nameId}`]: isFavorite ? true : deleteField(),
  });
}

export async function updateMemberDisplayName(
  config: FirebaseWebConfig,
  roomCode: string,
  displayName: string,
): Promise<void> {
  const { client, uid } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  await updateDoc(roomRef, {
    [`members.${uid}.displayName`]: displayName.trim() || 'Partner',
    [`members.${uid}.updatedAt`]: Date.now(),
  });
}
