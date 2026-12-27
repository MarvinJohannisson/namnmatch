import { deleteApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, type Auth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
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
import type {
  CustomNameInput,
  CustomNameRecord,
  FirebaseWebConfig,
  RoomData,
  SwipeDecision,
} from '../types';
import { buildCustomNameId } from '../data/names';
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
    return 'Åtkomst nekad i Firestore. Kontrollera att du har rätt rumskod eller uppdatera sidan.';
  }
  if (code.includes('unavailable') || msg.includes('offline')) {
    return 'Kunde inte nå databasen just nu. Kontrollera internetuppkopplingen.';
  }
  return msg || 'Något gick fel vid anslutningen.';
}

export async function createCoupleRoom(
  config: FirebaseWebConfig,
  displayName: string,
  initialSwipes: Record<string, SwipeDecision>,
  initialSurname = '',
  initialCustomNames: Record<string, CustomNameRecord> = {},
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
      if (code.includes('permission-denied')) continue;
      throw err;
    }

    const now = Date.now();
    await setDoc(roomRef, {
      code: roomCode,
      createdAt: now,
      memberUids: [uid],
      favorites: {},
      surname: initialSurname.trim().slice(0, 40),
      members: {
        [uid]: {
          uid,
          displayName: displayName.trim().slice(0, 40) || 'Partner 1',
          joinedAt: now,
          updatedAt: now,
          swipes: initialSwipes,
        },
      },
    });

    // Migrate any locally added custom names into the room's customNames subcollection
    for (const item of Object.values(initialCustomNames)) {
      await addRoomCustomName(
        config,
        roomCode,
        {
          name: item.name,
          gender: item.gender,
          origin: item.origin ?? (/[åäöÅÄÖ]/.test(item.name) ? 'svenskt' : 'engelskt'),
          meaning: item.meaning.trim().length >= 4 ? item.meaning.trim() : 'Klangfullt och personligt namnval',
          vibe: item.vibe?.trim() || 'Tidlöst',
          recent2y: item.recent2y ?? item.recent10y ?? 2,
          recent10y: item.recent10y ?? 2,
          last70y: item.last70y ?? 2,
          ...(item.namnsdag?.trim() ? { namnsdag: item.namnsdag.trim() } : {}),
        },
        false,
      ).catch(() => {});
    }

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
  let snap;
  try {
    snap = await getDoc(roomRef);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code.includes('permission-denied')) {
      throw new Error(
        `Parrummet ${roomCode} har redan två anslutna enheter (vanligt om länken först öppnades i Messenger/Safari och sedan som hemskärmsapp). Be din sambo trycka på "Frigör plats för ny enhet" i parrummet och försök igen.`,
      );
    }
    throw err;
  }

  if (!snap.exists()) {
    throw new Error(`Hittade inget parrum med koden ${roomCode}. Kontrollera koden och försök igen.`);
  }

  const data = snap.data() as RoomData;
  const existingUids = Array.isArray(data.memberUids)
    ? data.memberUids
    : Object.keys(data.members ?? {});

  const alreadyMember = existingUids.includes(uid);
  if (!alreadyMember && existingUids.length >= 2) {
    throw new Error(
      `Parrummet ${roomCode} har redan två anslutna enheter. Be din sambo trycka på "Frigör plats för ny enhet" i parrummet och försök igen.`,
    );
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
      displayName:
        displayName.trim().slice(0, 40) || (nextUids.length === 1 ? 'Partner 1' : 'Partner 2'),
      joinedAt: data.members?.[uid]?.joinedAt ?? now,
      updatedAt: now,
      swipes: mergedSwipes,
    },
  });

  return { roomCode, uid };
}

export async function releasePartnerSlot(
  config: FirebaseWebConfig,
  roomCode: string,
): Promise<void> {
  const { client, uid } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const data = snap.data() as RoomData;
  const otherUid = (data.memberUids ?? []).find((id) => id !== uid);
  if (!otherUid) return;

  await updateDoc(roomRef, {
    memberUids: [uid],
    [`members.${otherUid}`]: deleteField(),
  });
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

export function subscribeToRoomCustomNames(
  config: FirebaseWebConfig,
  roomCode: string,
  onData: (records: Record<string, CustomNameRecord>) => void,
  onError: (message: string) => void,
): () => void {
  let active = true;
  let unsubscribe: Unsubscribe | null = null;

  ensureFirebaseClient(config)
    .then(({ client }) => {
      if (!active) return;
      const colRef = collection(client.db, 'rooms', normalizeRoomCode(roomCode), 'customNames');
      unsubscribe = onSnapshot(
        colRef,
        (snap) => {
          if (!active) return;
          const map: Record<string, CustomNameRecord> = {};
          snap.forEach((docSnap) => {
            map[docSnap.id] = docSnap.data() as CustomNameRecord;
          });
          onData(map);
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

export async function resetRoomMemberSwipes(
  config: FirebaseWebConfig,
  roomCode: string,
): Promise<void> {
  const { client, uid } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  await updateDoc(roomRef, {
    [`members.${uid}.swipes`]: {},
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

export async function updateRoomSurname(
  config: FirebaseWebConfig,
  roomCode: string,
  surname: string,
): Promise<void> {
  const { client } = await ensureFirebaseClient(config);
  const roomRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode));
  await updateDoc(roomRef, {
    surname: surname.trim().slice(0, 40),
  });
}

export async function addRoomCustomName(
  config: FirebaseWebConfig,
  roomCode: string,
  input: CustomNameInput,
  autoLikeByAdder: boolean,
): Promise<CustomNameRecord> {
  const cleanName = input.name.trim().slice(0, 30);
  if (cleanName.length < 2) {
    throw new Error('Skriv in ett namn med minst 2 bokstäver.');
  }
  const cleanMeaning = input.meaning.trim().slice(0, 120);
  if (cleanMeaning.length < 4) {
    throw new Error('Skriv en kort betydelse eller beskrivning (minst 4 tecken).');
  }
  const cleanVibe = input.vibe.trim().slice(0, 30);
  if (cleanVibe.length < 2) {
    throw new Error('Välj en stil/känsla för namnet.');
  }
  const cleanNamnsdag = input.namnsdag?.trim().slice(0, 25);

  const id = buildCustomNameId(cleanName);
  const { client, uid } = await ensureFirebaseClient(config);
  const cleanCode = normalizeRoomCode(roomCode);
  const now = Date.now();
  const record: CustomNameRecord = {
    id,
    name: cleanName,
    gender: input.gender,
    origin: input.origin,
    meaning: cleanMeaning,
    vibe: cleanVibe,
    recent2y: input.recent2y,
    recent10y: input.recent10y,
    last70y: input.last70y,
    ...(cleanNamnsdag ? { namnsdag: cleanNamnsdag } : {}),
    addedBy: uid,
    createdAt: now,
  };

  const customRef = doc(client.db, 'rooms', cleanCode, 'customNames', id);
  await setDoc(customRef, record);

  if (autoLikeByAdder) {
    await recordRoomSwipe(config, cleanCode, id, 'like');
  }
  return record;
}

export async function removeRoomCustomName(
  config: FirebaseWebConfig,
  roomCode: string,
  nameId: string,
): Promise<void> {
  const { client } = await ensureFirebaseClient(config);
  const customRef = doc(client.db, 'rooms', normalizeRoomCode(roomCode), 'customNames', nameId);
  await deleteDoc(customRef);
}
