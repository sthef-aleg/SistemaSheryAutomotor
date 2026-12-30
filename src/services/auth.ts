import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db, firebaseConfig } from '../firebase';
import { auth } from '../firebaseAuth';
import { UserProfile, UserRole } from '../types';
import { logAudit } from './db';

const USERS = 'usuarios';
const SYSTEM_STATE = doc(db, 'sistema', 'estado');

export function login(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function logout() {
  return signOut(auth);
}

export function resetPassword(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, USERS, uid));
  return snap.exists() ? ({ uid, ...snap.data() } as UserProfile) : null;
}

/**
 * true si la cuenta con sesión es la del correo propietario (sistema/propietario).
 * Las reglas solo dejan leer ese documento a esa misma cuenta: para las demás falla.
 */
export async function isOwnerAccount(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'sistema', 'propietario'));
    const email = auth.currentUser?.email?.toLowerCase();
    return snap.exists() && !!email && snap.data().email === email;
  } catch {
    return false;
  }
}

/** true cuando ya existe el primer superadministrador. */
export async function isSystemInitialized(): Promise<boolean> {
  const snap = await getDoc(SYSTEM_STATE);
  return snap.exists() && snap.data().inicializado === true;
}

/** Primer arranque: crea la cuenta del superadministrador y cierra el alta inicial. */
export async function setupFirstAdmin(displayName: string, email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName });
  const batch = writeBatch(db);
  batch.set(doc(db, USERS, cred.user.uid), {
    email: cred.user.email,
    displayName,
    role: 'SUPERADMIN',
    active: true,
    createdAt: new Date().toISOString()
  });
  batch.set(SYSTEM_STATE, { inicializado: true, fecha: new Date().toISOString() });
  await batch.commit();
}

export async function listUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, USERS));
  return snap.docs
    .map(d => ({ uid: d.id, ...d.data() } as UserProfile))
    .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));
}

/**
 * Crea un usuario del personal sin cerrar la sesión del superadmin:
 * la cuenta se crea en una instancia secundaria de Firebase.
 */
export async function createStaffUser(params: {
  displayName: string;
  email: string;
  password: string;
  role: UserRole;
  sellerId?: string;
}): Promise<UserProfile> {
  const secondary = initializeApp(firebaseConfig, 'alta-usuario-' + Date.now());
  try {
    const secondaryAuth = getAuth(secondary);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, params.email.trim(), params.password);
    await updateProfile(cred.user, { displayName: params.displayName });
    const profile: Omit<UserProfile, 'uid'> = {
      email: cred.user.email || params.email.trim(),
      displayName: params.displayName,
      role: params.role,
      active: true,
      createdAt: new Date().toISOString(),
      ...(params.sellerId ? { sellerId: params.sellerId } : {})
    };
    await setDoc(doc(db, USERS, cred.user.uid), profile);
    await signOut(secondaryAuth);
    await logAudit('Alta de usuario', `${params.displayName} (${profile.email}) como ${params.role}`, 'Sistema');
    return { uid: cred.user.uid, ...profile };
  } finally {
    await deleteApp(secondary);
  }
}

export async function updateStaffUser(uid: string, changes: Partial<Pick<UserProfile, 'role' | 'active' | 'displayName' | 'sellerId'>>) {
  await updateDoc(doc(db, USERS, uid), changes);
  await logAudit('Cambio de usuario', `Usuario ${uid}: ${JSON.stringify(changes)}`, 'Sistema');
}

export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Email o contraseña incorrectos.',
    'auth/wrong-password': 'Email o contraseña incorrectos.',
    'auth/user-not-found': 'Email o contraseña incorrectos.',
    'auth/invalid-email': 'El email no es válido.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
    'auth/network-request-failed': 'Sin conexión a internet.',
    'permission-denied': 'No tienes permiso para esta acción.'
  };
  return map[code] || 'Ocurrió un error. Intenta de nuevo.';
}
