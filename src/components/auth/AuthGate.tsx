import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Loader2, LogIn, ShieldCheck, Mail, AlertTriangle } from 'lucide-react';
import { db, firebaseConfigured } from '../../firebase';
import { auth } from '../../firebaseAuth';
import { UserProfile } from '../../types';
import {
  login,
  logout,
  resetPassword,
  isSystemInitialized,
  setupFirstAdmin,
  isOwnerAccount,
  authErrorMessage
} from '../../services/auth';
import { setAuditUser } from '../../services/db';

interface AuthGateProps {
  children: (profile: UserProfile, onLogout: () => void) => React.ReactNode;
}

type GateState =
  | { kind: 'loading' }
  | { kind: 'signed-out'; initialized: boolean }
  | { kind: 'no-access'; user: User; reason: string }
  | { kind: 'ready'; profile: UserProfile };

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [state, setState] = useState<GateState>({ kind: 'loading' });

  useEffect(() => {
    let unsubProfile: (() => void) | undefined;
    const unsubAuth = onAuthStateChanged(auth, async user => {
      unsubProfile?.();
      if (!user) {
        let initialized = true;
        try {
          initialized = await isSystemInitialized();
        } catch {
          // Sin conexión: mostramos el login normal.
        }
        setState({ kind: 'signed-out', initialized });
        return;
      }
      // Solo el correo propietario es superadministrador; otro SUPERADMIN entra como Gerente
      // (igual que en firestore.rules).
      const owner = await isOwnerAccount();
      // El perfil se escucha en vivo: si el superadmin cambia el rol o desactiva
      // la cuenta, se aplica sin recargar.
      unsubProfile = onSnapshot(
        doc(db, 'usuarios', user.uid),
        snap => {
          if (!snap.exists()) {
            setState({ kind: 'no-access', user, reason: 'Tu cuenta no tiene un perfil asignado en el sistema.' });
            return;
          }
          const stored = { uid: user.uid, ...snap.data() } as UserProfile;
          const profile: UserProfile =
            stored.role === 'SUPERADMIN' && !owner ? { ...stored, role: 'GERENTE' } : stored;
          if (!profile.active) {
            setState({ kind: 'no-access', user, reason: 'Tu cuenta está desactivada. Consulta con el administrador.' });
            return;
          }
          setAuditUser({ email: profile.email, name: profile.displayName, role: profile.role });
          setState({ kind: 'ready', profile });
        },
        () => setState({ kind: 'no-access', user, reason: 'No se pudo verificar tu acceso.' })
      );
    });
    return () => {
      unsubProfile?.();
      unsubAuth();
    };
  }, []);

  if (!firebaseConfigured) {
    return (
      <Screen>
        <AlertTriangle className="text-amber-400 mx-auto mb-3" size={32} />
        <h1 className="text-lg font-extrabold text-center">Falta configurar Firebase</h1>
        <p className="text-sm text-neutral-400 text-center mt-2">
          Copia <code>.env.example</code> como <code>.env</code> y completa los datos del proyecto.
        </p>
      </Screen>
    );
  }

  if (state.kind === 'loading') {
    return (
      <Screen>
        <Loader2 className="animate-spin text-amber-400 mx-auto" size={32} />
      </Screen>
    );
  }

  if (state.kind === 'signed-out') {
    return state.initialized ? <LoginForm /> : <SetupForm />;
  }

  if (state.kind === 'no-access') {
    return (
      <Screen>
        <AlertTriangle className="text-red-400 mx-auto mb-3" size={32} />
        <h1 className="text-lg font-extrabold text-center">Sin acceso</h1>
        <p className="text-sm text-neutral-400 text-center mt-2">{state.reason}</p>
        <p className="text-xs text-neutral-500 text-center mt-1">{state.user.email}</p>
        <button onClick={() => logout()} className={btnSecondary + ' mt-6'}>
          Cerrar sesión
        </button>
      </Screen>
    );
  }

  return <>{children(state.profile, () => logout())}</>;
};

/* ----------------------------------------------------------------------- */

const input =
  'w-full bg-[#283550] border border-neutral-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none';
const btnPrimary =
  'w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm py-2.5 rounded-xl transition-colors disabled:opacity-60 cursor-pointer';
const btnSecondary =
  'w-full text-sm text-neutral-300 hover:text-white border border-neutral-700 hover:border-neutral-500 py-2.5 rounded-xl cursor-pointer';

const Screen: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-[#1C2536] text-white flex items-center justify-center p-4 font-sans">
    <div className="w-full max-w-sm bg-[#1F2839] border border-neutral-800 rounded-2xl p-6 shadow-2xl">
      <img src="/logo.png" alt="Shery Automotores" className="w-14 h-14 mx-auto mb-2" />
      <p className="text-center text-[11px] text-amber-400 font-bold tracking-widest uppercase mb-5">
        Shery Automotores · Sistema
      </p>
      {children}
    </div>
  </div>
);

const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    setError('');
    setInfo('');
    if (!email) {
      setError('Escribe tu email y vuelve a tocar "Olvidé mi contraseña".');
      return;
    }
    try {
      await resetPassword(email);
      setInfo('Si el email existe, te enviamos un enlace para cambiar la contraseña.');
    } catch (err) {
      setError(authErrorMessage(err));
    }
  };

  return (
    <Screen>
      <form onSubmit={submit} className="space-y-3">
        <h1 className="text-lg font-extrabold text-center mb-1">Iniciar sesión</h1>
        <input className={input} type="email" autoComplete="username" placeholder="Email"
          value={email} onChange={e => setEmail(e.target.value)} required />
        <input className={input} type="password" autoComplete="current-password" placeholder="Contraseña"
          value={password} onChange={e => setPassword(e.target.value)} required />
        {error && <p className="text-xs text-red-400">{error}</p>}
        {info && <p className="text-xs text-emerald-400">{info}</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
          Entrar
        </button>
        <button type="button" onClick={forgot} className="w-full text-xs text-neutral-400 hover:text-white flex items-center justify-center gap-1.5 pt-1 cursor-pointer">
          <Mail size={13} /> Olvidé mi contraseña
        </button>
      </form>
    </Screen>
  );
};

const SetupForm: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Usa una contraseña de al menos 8 caracteres.');
    if (password !== confirm) return setError('Las contraseñas no coinciden.');
    setBusy(true);
    try {
      await setupFirstAdmin(name.trim(), email, password);
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <form onSubmit={submit} className="space-y-3">
        <ShieldCheck className="text-amber-400 mx-auto" size={28} />
        <h1 className="text-lg font-extrabold text-center">Configuración inicial</h1>
        <p className="text-xs text-neutral-400 text-center">
          Crea la cuenta del superadministrador. Solo se hace una vez; después los demás usuarios se crean desde el sistema.
        </p>
        <input className={input} placeholder="Nombre completo" value={name} onChange={e => setName(e.target.value)} required />
        <input className={input} type="email" autoComplete="username" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className={input} type="password" autoComplete="new-password" placeholder="Contraseña (mín. 8)" value={password} onChange={e => setPassword(e.target.value)} required />
        <input className={input} type="password" autoComplete="new-password" placeholder="Repetir contraseña" value={confirm} onChange={e => setConfirm(e.target.value)} required />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
          Crear superadministrador
        </button>
      </form>
    </Screen>
  );
};
