import { UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: 'Superadministrador',
  GERENTE: 'Dueño / Gerente',
  ADMINISTRADOR: 'Administrador',
  VENDEDOR: 'Vendedor',
  MARKETING: 'Marketing'
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  SUPERADMIN: 'Acceso total, incluida la gestión de usuarios.',
  GERENTE: 'Supervisión total: finanzas, costos, auditoría y ajustes.',
  ADMINISTRADOR: 'Stock, CRM, importaciones, reservas y ventas.',
  VENDEDOR: 'Clientes, reservas y ventas. Sin costos internos.',
  MARKETING: 'Solo catálogo: fotos y publicación de vehículos.'
};

export type Module =
  | 'inventario'
  | 'importaciones'
  | 'crm'
  | 'vendedores'
  | 'reservas'
  | 'ventas'
  | 'comisiones'
  | 'finanzas'
  | 'usuarios'
  | 'configuracion';

// Debe coincidir con firestore.rules: la interfaz oculta, las reglas protegen.
const ACCESS: Record<Module, UserRole[]> = {
  inventario: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR', 'MARKETING'],
  importaciones: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR'],
  crm: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR'],
  vendedores: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR'],
  reservas: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR'],
  ventas: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR'],
  comisiones: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR', 'VENDEDOR'],
  finanzas: ['SUPERADMIN', 'GERENTE'],
  usuarios: ['SUPERADMIN', 'GERENTE', 'ADMINISTRADOR'],
  configuracion: ['SUPERADMIN', 'GERENTE']
};

/**
 * Roles que puede dar quien crea un usuario. SUPERADMIN no lo asigna nadie, y un
 * Administrador no puede crear Dueños/Gerentes (tendría así más acceso que el suyo).
 */
export function assignableRoles(role: UserRole): UserRole[] {
  if (role === 'SUPERADMIN' || role === 'GERENTE') return ['GERENTE', 'ADMINISTRADOR', 'VENDEDOR', 'MARKETING'];
  if (role === 'ADMINISTRADOR') return ['ADMINISTRADOR', 'VENDEDOR', 'MARKETING'];
  return [];
}

export function can(role: UserRole, module: Module): boolean {
  return ACCESS[module].includes(role);
}
