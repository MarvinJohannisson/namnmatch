export type NameGender = 'flicka' | 'pojke' | 'unisex';
export type NameOrigin = 'svenskt' | 'nordiskt' | 'engelskt' | 'eget';
export type SwipeDecision = 'like' | 'pass';

export interface BabyName {
  id: string;
  name: string;
  gender: NameGender;
  origin: NameOrigin;
  meaning: string;
  vibe: string;
  namnsdag?: string;
  variants?: string[];
  addedBy?: string;
}

export interface CustomNameRecord {
  id: string;
  name: string;
  gender: NameGender;
  meaning: string;
  addedBy: string;
  createdAt: number;
}

export type GenderFilter = 'alla' | NameGender;
export type OriginFilter = 'alla' | 'svenskt' | 'nordiskt' | 'engelskt';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export interface RoomMember {
  uid: string;
  displayName: string;
  joinedAt: number;
  swipes: Record<string, SwipeDecision>;
  updatedAt: number;
}

export interface RoomData {
  code: string;
  createdAt: number;
  memberUids: string[];
  favorites: Record<string, boolean>;
  members: Record<string, RoomMember>;
  surname?: string;
}

export type SyncStatus =
  | 'unconfigured'
  | 'connecting'
  | 'ready_no_room'
  | 'connected'
  | 'error';
