import React, { useState } from 'react';
import {
  LayoutDashboard,
  Car,
  Users,
  UserCheck,
  CalendarCheck,
  ShoppingBag,
  Percent,
  Compass,
  BarChart3,
  Sliders,
  ExternalLink,
  LogOut,
  Menu,
  X,
  KeyRound
} from 'lucide-react';
import { UserProfile } from '../../types';
import { ROLE_LABELS, can } from '../../services/permissions';

interface AdminLayoutProps {
  currentModule: string;
  onSelectModule: (module: string) => void;
  profile: UserProfile;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentModule,
  onSelectModule,
  profile,
  onLogout,
  children
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const role = profile.role;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, visible: true },
    { id: 'inventario', label: 'Inventario', icon: Car, visible: can(role, 'inventario') },
    { id: 'importaciones', label: 'Importación 13 Etapas', icon: Compass, visible: can(role, 'importaciones') },
    { id: 'crm', label: 'Clientes & CRM', icon: Users, visible: can(role, 'crm') },
    { id: 'vendedores', label: 'Vendedores', icon: UserCheck, visible: can(role, 'vendedores') },
    { id: 'reservas', label: 'Reservas', icon: CalendarCheck, visible: can(role, 'reservas') },
    { id: 'ventas', label: 'Ventas Realizadas', icon: ShoppingBag, visible: can(role, 'ventas') },
    { id: 'comisiones', label: 'Comisiones %', icon: Percent, visible: can(role, 'comisiones') },
    { id: 'finanzas', label: 'Finanzas & Reportes', icon: BarChart3, visible: can(role, 'finanzas') },
    { id: 'usuarios', label: 'Usuarios & Accesos', icon: KeyRound, visible: can(role, 'usuarios') },
    { id: 'configuracion', label: 'Auditoría & Ajustes', icon: Sliders, visible: can(role, 'configuracion') }
  ];

  const selectModule = (id: string) => {
    onSelectModule(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-white flex flex-col lg:flex-row font-sans">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 lg:min-h-screen bg-[#0C111A] border-b lg:border-b-0 lg:border-r border-neutral-800/80 flex flex-col justify-between shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto z-40">
        <div>
          {/* Marca */}
          <div className="p-4 lg:p-5 border-b border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/logo.svg" alt="Shery Automotores" className="w-10 h-10 object-contain" />
              <div>
                <h1 className="font-extrabold text-sm text-white tracking-wider uppercase leading-none">
                  Shery Automotores
                </h1>
                <span className="text-[10px] text-amber-400 font-semibold tracking-widest uppercase">
                  Gestión Concesionaria
                </span>
              </div>
            </div>
            <button
              onClick={() => setMenuOpen(o => !o)}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="lg:hidden text-neutral-300 hover:text-white p-2 rounded-lg bg-neutral-800"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <div className={`${menuOpen ? 'block' : 'hidden'} lg:block`}>
            {/* Usuario conectado */}
            <div className="p-4 bg-[#111723] border-b border-neutral-800/80">
              <p className="text-sm font-bold text-white truncate">{profile.displayName || profile.email}</p>
              <p className="text-[11px] text-neutral-400 truncate">{profile.email}</p>
              <span className="inline-block mt-2 text-[10px] font-extrabold uppercase tracking-wider bg-amber-400/15 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">
                {ROLE_LABELS[role]}
              </span>
            </div>

            {/* Navegación */}
            <nav className="p-3 space-y-1">
              {menuItems.filter(m => m.visible).map(item => {
                const Icon = item.icon;
                const isActive = currentModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectModule(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-400 text-black shadow-md'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
                    }`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-neutral-800 space-y-2">
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 border border-neutral-700 hover:border-neutral-500 bg-neutral-800/40 hover:bg-neutral-800 text-neutral-300 hover:text-white text-xs font-semibold py-2 px-3 rounded-xl transition-all"
              >
                <ExternalLink size={14} />
                <span>Ver Web Pública</span>
              </a>
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-bold py-2 px-3 rounded-xl transition-all cursor-pointer"
              >
                <LogOut size={14} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Contenido */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        <header className="bg-[#0C111A]/80 backdrop-blur-md border-b border-neutral-800/80 px-4 sm:px-6 py-3.5 flex items-center justify-between sticky top-0 z-30">
          <h2 className="text-base font-extrabold text-white">
            {menuItems.find(m => m.id === currentModule)?.label || currentModule}
          </h2>
          <span className="hidden sm:inline text-xs text-neutral-400">
            {ROLE_LABELS[role]}
          </span>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-[#07090E]">{children}</main>
      </div>
    </div>
  );
};
