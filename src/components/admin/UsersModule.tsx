import React, { useEffect, useState } from 'react';
import { UserPlus, Loader2, KeyRound, Power } from 'lucide-react';
import { Seller, UserProfile, UserRole } from '../../types';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, assignableRoles } from '../../services/permissions';
import {
  listUsers,
  createStaffUser,
  updateStaffUser,
  resetPassword,
  authErrorMessage
} from '../../services/auth';

interface UsersModuleProps {
  currentUser: UserProfile;
  sellers: Seller[];
}

const input =
  'w-full bg-[#283550] border border-neutral-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-white outline-none';

export const UsersModule: React.FC<UsersModuleProps> = ({ currentUser, sellers }) => {
  // Dueños y administradores crean usuarios; cambiar roles o desactivar es solo del superadministrador.
  const isSuper = currentUser.role === 'SUPERADMIN';
  const roles = assignableRoles(currentUser.role);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [form, setForm] = useState({ displayName: '', email: '', password: '', role: 'VENDEDOR' as UserRole, sellerId: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await listUsers(currentUser.role));
    } catch (err) {
      setMsg({ type: 'error', text: authErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (form.password.length < 8) {
      setMsg({ type: 'error', text: 'La contraseña inicial debe tener al menos 8 caracteres.' });
      return;
    }
    setSaving(true);
    try {
      await createStaffUser({ ...form, sellerId: form.role === 'VENDEDOR' ? form.sellerId : undefined });
      setMsg({ type: 'ok', text: `Usuario ${form.email} creado. Pásale su contraseña inicial por un medio privado.` });
      setForm({ displayName: '', email: '', password: '', role: 'VENDEDOR', sellerId: '' });
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: authErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const change = async (u: UserProfile, changes: Partial<UserProfile>) => {
    setMsg(null);
    try {
      await updateStaffUser(u.uid, changes);
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: authErrorMessage(err) });
    }
  };

  const sendReset = async (u: UserProfile) => {
    try {
      await resetPassword(u.email);
      setMsg({ type: 'ok', text: `Enlace para cambiar contraseña enviado a ${u.email}.` });
    } catch (err) {
      setMsg({ type: 'error', text: authErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {msg && (
        <div className={`text-sm rounded-xl px-4 py-3 border ${msg.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
          {msg.text}
        </div>
      )}

      <form onSubmit={create} className="bg-[#1F2839] border border-neutral-800 rounded-2xl p-5 space-y-4">
        <h3 className="font-extrabold flex items-center gap-2"><UserPlus size={18} className="text-amber-400" /> Nuevo usuario</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={input} placeholder="Nombre completo" value={form.displayName}
            onChange={e => setForm({ ...form, displayName: e.target.value })} required />
          <input className={input} type="email" placeholder="Email" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} required />
          <input className={input} type="text" autoComplete="off" placeholder="Contraseña inicial (mín. 8)" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })} required />
          <select className={input} value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserRole })}>
            {roles.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
          {form.role === 'VENDEDOR' && (
            <select className={input} value={form.sellerId} onChange={e => setForm({ ...form, sellerId: e.target.value })}>
              <option value="">Vincular a ficha de vendedor (opcional)</option>
              {sellers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>
        <p className="text-xs text-neutral-400">{ROLE_DESCRIPTIONS[form.role]}</p>
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm px-4 py-2 rounded-xl disabled:opacity-60 cursor-pointer">
          {saving ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />} Crear usuario
        </button>
      </form>

      <div className="bg-[#1F2839] border border-neutral-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3 border-b border-neutral-800 font-extrabold">Usuarios del sistema</div>
        {loading ? (
          <div className="p-6 flex justify-center"><Loader2 className="animate-spin text-amber-400" /></div>
        ) : (
          <ul className="divide-y divide-neutral-800">
            {users.map(u => {
              const isMe = u.uid === currentUser.uid;
              return (
                <li key={u.uid} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold truncate ${u.active ? 'text-white' : 'text-neutral-500 line-through'}`}>
                      {u.displayName} {isMe && <span className="text-[10px] text-amber-400">(tú)</span>}
                    </p>
                    <p className="text-xs text-neutral-400 truncate">{u.email}</p>
                  </div>
                  <select className={input + ' sm:w-48'} value={u.role} disabled={isMe || !isSuper}
                    onChange={e => change(u, { role: e.target.value as UserRole })}>
                    {(roles.includes(u.role) ? roles : [u.role, ...roles]).map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button onClick={() => sendReset(u)} title="Enviar enlace para cambiar contraseña"
                      className="p-2 rounded-lg border border-neutral-700 text-neutral-300 hover:text-white cursor-pointer">
                      <KeyRound size={15} />
                    </button>
                    {!isMe && isSuper && (
                      <button onClick={() => change(u, { active: !u.active })}
                        title={u.active ? 'Desactivar acceso' : 'Reactivar acceso'}
                        className={`p-2 rounded-lg border cursor-pointer ${u.active ? 'border-red-500/30 text-red-300' : 'border-emerald-500/30 text-emerald-300'}`}>
                        <Power size={15} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
