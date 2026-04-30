import { getApp, getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  updateProfile,
} from "firebase/auth";
import {
  getDatabase,
  ref,
  set,
  update,
  get,
  onValue,
  remove,
} from "firebase/database";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: "AIzaSyBAYITGMzXaPJxY15DDi3ReeIrIP82-sxo",
  authDomain: "fleev-a1f67.firebaseapp.com",
  databaseURL: "https://fleev-a1f67-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "fleev-a1f67",
  storageBucket: "fleev-a1f67.firebasestorage.app",
  messagingSenderId: "751134276148",
  appId: "1:751134276148:web:5f967994e3bde4fb852861",
  measurementId: "G-B7TVRGXVP0",
};

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

let firebaseAuthInstance;

if (Platform.OS === "web") {
  firebaseAuthInstance = getAuth(firebaseApp);
} else {
  try {
    firebaseAuthInstance = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    firebaseAuthInstance = getAuth(firebaseApp);
  }
}

export const firebaseAuth = firebaseAuthInstance;
export const firebaseDb = getDatabase(firebaseApp);

export {
  ref,
  set,
  update,
  get,
  onValue,
  remove,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  signInWithCredential,
  GoogleAuthProvider,
  updateProfile,
};

export function userRecordRef(uid) {
  return ref(firebaseDb, `users/${uid}`);
}

export function personalCycleRef(uid) {
  return ref(firebaseDb, `cycleProfiles/${uid}`);
}

export function sharedCycleRef(code) {
  return ref(firebaseDb, `sharedCycles/${code}`);
}

export function sharedCycleProfileRef(code) {
  return ref(firebaseDb, `sharedCycles/${code}/profile`);
}

export function sharedCycleMembersRef(code) {
  return ref(firebaseDb, `sharedCycles/${code}/members`);
}

export function sharedCycleMemberRef(code, uid) {
  return ref(firebaseDb, `sharedCycles/${code}/members/${uid}`);
}

export async function readOnce(dbRef) {
  const snapshot = await get(dbRef);
  return snapshot.exists() ? snapshot.val() : null;
}

export function makeInviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export function normalizeFirebaseProfile(profile) {
  if (!profile) {
    return null;
  }

  return {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
}

export async function syncUserRecord(uid, patch) {
  await update(userRecordRef(uid), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function ensureUserRecord(user, extra = {}) {
  if (!user?.uid) {
    return;
  }

  await update(userRecordRef(user.uid), {
    uid: user.uid,
    email: user.email ?? "",
    displayName: user.displayName ?? "",
    sharedCycleCode: extra.sharedCycleCode ?? null,
    createdAt: extra.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export async function createPersonalProfile(uid, profile) {
  if (!uid) {
    return;
  }

  await set(personalCycleRef(uid), normalizeFirebaseProfile(profile));
}

export async function createSharedCycleRoom(code, uid, profile, displayName) {
  await set(sharedCycleRef(code), {
    code,
    ownerUid: uid,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    profile: normalizeFirebaseProfile(profile),
    members: {
      [uid]: {
        displayName: displayName ?? "",
        joinedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    },
  });

  await syncUserRecord(uid, {
    sharedCycleCode: code,
  });
}

export async function writeSharedCycleProfile(code, profile) {
  await set(sharedCycleProfileRef(code), normalizeFirebaseProfile(profile));
}

export async function joinSharedCycleRoom(code, uid, displayName) {
  const snapshot = await get(sharedCycleRef(code));

  if (!snapshot.exists()) {
    return null;
  }

  await update(sharedCycleMembersRef(code), {
    [uid]: {
      displayName: displayName ?? "",
      joinedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });

  await syncUserRecord(uid, {
    sharedCycleCode: code,
  });

  return snapshot.val();
}

export async function leaveSharedCycleRoom(code, uid) {
  if (!code || !uid) {
    return;
  }

  await remove(ref(firebaseDb, `sharedCycles/${code}/members/${uid}`));
}

export function authStateListener(callback) {
  return onAuthStateChanged(firebaseAuth, callback);
}

export async function signInWithEmail(email, password) {
  return signInWithEmailAndPassword(firebaseAuth, email, password);
}

export async function signInWithGoogleIdToken(idToken) {
  const credential = GoogleAuthProvider.credential(idToken);
  return signInWithCredential(firebaseAuth, credential);
}

export async function signUpWithEmail(email, password, displayName) {
  const result = await createUserWithEmailAndPassword(firebaseAuth, email, password);

  if (displayName) {
    await updateProfile(result.user, { displayName });
  }

  return result;
}

export function signOutFirebase() {
  return signOut(firebaseAuth);
}
