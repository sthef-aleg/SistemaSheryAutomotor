import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { db } from './firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';

// Types
import {
  Vehicle,
  Client,
  Seller,
  Reservation,
  Sale,
  Commission,
  ImportRequest,
  CompanyConfig,
  UserRole,
  UserProfile
} from './types';

// Data & Services
import {
  getVehicles,
  getClients,
  getSellers,
  getReservations,
  getSales,
  getCommissions,
  getImportRequests,
  getCompanyConfig,
  getPublicVehicles
} from './services/db';
import { can } from './services/permissions';
import { getWhatsAppLink, isWhatsAppUrl } from './utils/formatters';
import { WHATSAPP_EXTRA, WHATSAPP_NUMEROS } from './data/sucursales';

import { initialCompanyConfig } from './data/mockData';

// Public Components
import { Navbar } from './components/public/Navbar';
import { Hero } from './components/public/Hero';
import { FilterBar, FilterState } from './components/public/FilterBar';
import { VehicleCard } from './components/public/VehicleCard';
import { VehicleDetailModal } from './components/public/VehicleDetailModal';
import { ImportRequestSection } from './components/public/ImportRequestSection';
import { TrustStrip } from './components/public/TrustStrip';
import { AboutSection } from './components/public/AboutSection';
import { ContactSection } from './components/public/ContactSection';
import { Footer } from './components/public/Footer';
import { FloatingWhatsApp } from './components/public/FloatingWhatsApp';

// Admin Components: se cargan aparte, solo al entrar a /admin, para que la web pública baje menos.
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(m => ({ default: m.AdminLayout })));
const DashboardModule = lazy(() => import('./components/admin/DashboardModule').then(m => ({ default: m.DashboardModule })));
const InventoryModule = lazy(() => import('./components/admin/InventoryModule').then(m => ({ default: m.InventoryModule })));
const CrmModule = lazy(() => import('./components/admin/CrmModule').then(m => ({ default: m.CrmModule })));
const SellersModule = lazy(() => import('./components/admin/SellersModule').then(m => ({ default: m.SellersModule })));
const ImportsModule = lazy(() => import('./components/admin/ImportsModule').then(m => ({ default: m.ImportsModule })));
const SalesReservationsModule = lazy(() => import('./components/admin/SalesReservationsModule').then(m => ({ default: m.SalesReservationsModule })));
const CommissionsModule = lazy(() => import('./components/admin/CommissionsModule').then(m => ({ default: m.CommissionsModule })));
const FinancesReportsModule = lazy(() => import('./components/admin/FinancesReportsModule').then(m => ({ default: m.FinancesReportsModule })));
const AuditSettingsModule = lazy(() => import('./components/admin/AuditSettingsModule').then(m => ({ default: m.AuditSettingsModule })));
const UsersModule = lazy(() => import('./components/admin/UsersModule').then(m => ({ default: m.UsersModule })));

// Icons
import {
  Car,
  ArrowRight,
  ShieldAlert,
  ArrowUpDown,
  Compass,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  X,
  Ship
} from 'lucide-react';

interface AppProps {
  mode: 'public' | 'admin';
  profile?: UserProfile;
  onLogout?: () => void;
}

export default function App({ mode, profile, onLogout }: AppProps) {
  const isAdminMode = mode === 'admin';
  const [adminModule, setAdminModule] = useState('dashboard');
  const currentRole: UserRole = profile?.role ?? 'VENDEDOR';
  const [activePublicSection, setActivePublicSection] = useState('inicio');

  // Application Data States
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [importRequests, setImportRequests] = useState<ImportRequest[]>([]);
  const [config, setConfig] = useState<CompanyConfig>(initialCompanyConfig);

  // UI Interactive States
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [filters, setFilters] = useState<FilterState>({
    make: '',
    model: '',
    year: '',
    fuel: '',
    transmission: '',
    maxPrice: 0
  });

  // Stock Pagination & Sort
  const [sortBy, setSortBy] = useState<'recientes' | 'precio_menor' | 'precio_mayor' | 'km_menor'>('recientes');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Load all data on mount
  const refreshAllData = async () => {
    try {
      if (!isAdminMode) {
        // La web pública solo lee el catálogo publicado y los datos de contacto.
        const [vList, cfg] = await Promise.all([getPublicVehicles(), getCompanyConfig()]);
        setVehicles(vList);
        if (cfg) setConfig(cfg);
        return;
      }
      const [vList, cList, sList, rList, slList, comList, impList, cfg] = await Promise.all([
        getVehicles(),
        getClients(),
        getSellers(),
        getReservations(),
        getSales(),
        getCommissions(),
        getImportRequests(),
        getCompanyConfig()
      ]);

      setVehicles(vList);
      setClients(cList);
      setSellers(sList);
      setReservations(rList);
      setSales(slList);
      setCommissions(comList);
      setImportRequests(impList);
      if (cfg) setConfig(cfg);
    } catch (err) {
      console.warn('Data load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshAllData();
    if (isAdminMode) return;

    // Catálogo público en vivo: los cambios del inventario aparecen sin recargar.
    const unsubscribe = onSnapshot(
      query(collection(db, 'inventory'), where('published', '==', true)),
      snapshot => {
        setVehicles(snapshot.docs.map(d => ({ id: d.id, buyPriceGs: 0, expensesGs: 0, ...d.data() } as Vehicle)));
      },
      error => console.warn('Catálogo en vivo no disponible:', error.message)
    );
    return () => unsubscribe();
  }, []);

  // Public Catalog Filtered & Sorted List
  // Catálogo: publicados disponibles, más los vendidos (salvo que se apague "mostrar como VENDIDO").
  const availablePublicStock = useMemo(() => {
    return vehicles.filter(
      v => v.published && (v.status === 'disponible' || (v.status === 'vendido' && v.showWhenSold !== false))
    );
  }, [vehicles]);

  // Los enlaces de WhatsApp Business (wa.me/message/...) no aceptan texto precargado:
  // los botones que mandan un mensaje armado usan un número.
  const messageNumber = isWhatsAppUrl(config.whatsapp) ? WHATSAPP_EXTRA.numero : config.whatsapp;
  const messageNumbers = useMemo(() => {
    const list = [...WHATSAPP_NUMEROS];
    const ultimos9 = (n: string) => n.replace(/\D/g, '').slice(-9);
    if (!isWhatsAppUrl(config.whatsapp) && !list.some(n => ultimos9(n.numero) === ultimos9(config.whatsapp))) {
      list.unshift({ numero: config.whatsapp, etiqueta: config.whatsapp });
    }
    return list;
  }, [config.whatsapp]);

  // Autos en camino: comprados e importándose, en su propia sección.
  const onTheWayStock = useMemo(
    () => vehicles.filter(v => v.published && v.status === 'en_camino').sort((a, b) => (b.year || 0) - (a.year || 0)),
    [vehicles]
  );

  const filteredStock = useMemo(() => {
    return availablePublicStock.filter(v => {
      const matchMake = !filters.make || v.make.toLowerCase() === filters.make.toLowerCase();
      const matchModel = !filters.model || v.model.toLowerCase() === filters.model.toLowerCase();
      const matchYear = !filters.year || v.year.toString() === filters.year;
      const matchFuel = !filters.fuel || v.fuel === filters.fuel;
      const matchTrans = !filters.transmission || v.transmission === filters.transmission;
      const matchPrice = !filters.maxPrice || v.priceGs <= filters.maxPrice;

      return matchMake && matchModel && matchYear && matchFuel && matchTrans && matchPrice;
    });
  }, [availablePublicStock, filters]);

  const sortedStock = useMemo(() => {
    const list = [...filteredStock];
    // Km sin cargar (0) va al final al ordenar por kilometraje.
    const km = (v: Vehicle) => (v.km > 0 ? v.km : Number.MAX_SAFE_INTEGER);
    const compare =
      sortBy === 'precio_menor' ? (a: Vehicle, b: Vehicle) => a.priceGs - b.priceGs
      : sortBy === 'precio_mayor' ? (a: Vehicle, b: Vehicle) => b.priceGs - a.priceGs
      : sortBy === 'km_menor' ? (a: Vehicle, b: Vehicle) => km(a) - km(b)
      : (a: Vehicle, b: Vehicle) => (b.year || 0) - (a.year || 0);
    // Los vendidos siempre al final, después de los disponibles.
    const sold = (v: Vehicle) => (v.status === 'vendido' ? 1 : 0);
    return list.sort((a, b) => sold(a) - sold(b) || compare(a, b));
  }, [filteredStock, sortBy]);

  // Paginated vehicles
  const totalPages = Math.ceil(sortedStock.length / itemsPerPage) || 1;
  const paginatedVehicles = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedStock.slice(start, start + itemsPerPage);
  }, [sortedStock, currentPage]);

  // Unique options for FilterBar
  const uniqueMakes = useMemo(() => Array.from(new Set(availablePublicStock.map(v => v.make))), [availablePublicStock]);
  const uniqueModels = useMemo(() => {
    const scope = filters.make
      ? availablePublicStock.filter(v => v.make.toLowerCase() === filters.make.toLowerCase())
      : availablePublicStock;
    return Array.from(new Set(scope.map(v => v.model)));
  }, [availablePublicStock, filters.make]);
  const uniqueYears = useMemo(() => Array.from(new Set(availablePublicStock.map(v => v.year))).sort((a, b) => b - a), [availablePublicStock]);
  const uniqueFuels = useMemo(() => Array.from(new Set(availablePublicStock.map(v => v.fuel))), [availablePublicStock]);

  // Smooth scroll helper
  const handleScrollTo = (sectionId: string) => {
    setActivePublicSection(sectionId);
    if (sectionId === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const elem = document.getElementById(`seccion-${sectionId}`);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  /* =========================================================================
     ADMINISTRATIVE VIEW
     ========================================================================= */
  if (isAdminMode) {
    return (
      <div className="min-h-screen bg-[#1C2536] text-white flex flex-col font-sans">
        <Suspense fallback={<div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Cargando…</div>}>
        <AdminLayout
          currentModule={adminModule}
          onSelectModule={setAdminModule}
          profile={profile!}
          onLogout={onLogout ?? (() => {})}
        >
          {adminModule === 'dashboard' && (
            <DashboardModule
              vehicles={vehicles}
              clients={clients}
              sales={sales}
              reservations={reservations}
              importRequests={importRequests}
              commissions={commissions}
              currentRole={currentRole}
              onNavigateModule={setAdminModule}
            />
          )}

          {adminModule === 'inventario' && (
            <InventoryModule
              vehicles={vehicles}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}

          {adminModule === 'importaciones' && (
            <ImportsModule
              importRequests={importRequests}
              sellers={sellers}
              onRefresh={refreshAllData}
            />
          )}

          {adminModule === 'crm' && (
            <CrmModule
              clients={clients}
              sellers={sellers}
              vehicles={vehicles}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}

          {adminModule === 'vendedores' && (
            <SellersModule
              sellers={sellers}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}

          {adminModule === 'reservas' && (
            <SalesReservationsModule
              reservations={reservations}
              sales={sales}
              vehicles={vehicles}
              clients={clients}
              sellers={sellers}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}

          {adminModule === 'ventas' && (
            <SalesReservationsModule
              reservations={reservations}
              sales={sales}
              vehicles={vehicles}
              clients={clients}
              sellers={sellers}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}

          {adminModule === 'comisiones' && (
            <CommissionsModule
              commissions={commissions}
              sellers={sellers}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}

          {adminModule === 'finanzas' && (
            <FinancesReportsModule
              vehicles={vehicles}
              sales={sales}
              commissions={commissions}
            />
          )}

          {adminModule === 'usuarios' && can(currentRole, 'usuarios') && (
            <UsersModule currentUser={profile!} sellers={sellers} />
          )}

          {adminModule === 'configuracion' && (
            <AuditSettingsModule
              config={config}
              onRefresh={refreshAllData}
              currentRole={currentRole}
            />
          )}
        </AdminLayout>
        </Suspense>
      </div>
    );
  }

  /* =========================================================================
     PUBLIC WEBSITE VIEW (Fidelidad Estricta a la Referencia)
     ========================================================================= */
  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 font-sans selection:bg-amber-400 selection:text-black">
      {/* 1. Header & Navigation */}
      <Navbar
        activeSection={activePublicSection}
        onNavigate={handleScrollTo}
        onOpenContactModal={() => setIsContactModalOpen(true)}
        whatsappNumber={config.whatsapp}
      />

      {/* 2. Hero Section matching reference image */}
      <Hero
        onExploreStock={() => handleScrollTo('stock')}
        onRequestImport={() => handleScrollTo('importacion')}
      />

      {/* 3. Floating Filter Bar */}
      <FilterBar
        filters={filters}
        onFilterChange={f => {
          setFilters(f);
          setCurrentPage(1);
        }}
        availableMakes={uniqueMakes}
        availableModels={uniqueModels}
        availableYears={uniqueYears}
        availableFuels={uniqueFuels}
        totalResultsCount={filteredStock.length}
      />

      {/* 4. Section: Nuestro Stock */}
      <section id="seccion-stock" className="py-20 max-w-7xl mx-auto px-4 sm:px-8 lg:px-16">
        {/* Section Header with Blue Accent Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-8 bg-[#007BFF] rounded-full" />
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Nuestro Stock
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs">
            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 bg-[#FFFFFF] border border-slate-200 px-3 py-1.5 rounded-xl">
              <ArrowUpDown size={14} className="text-amber-600" />
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="bg-transparent text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="recientes" className="bg-[#FFFFFF]">Más recientes</option>
                <option value="precio_menor" className="bg-[#FFFFFF]">Menor precio</option>
                <option value="precio_mayor" className="bg-[#FFFFFF]">Mayor precio</option>
                <option value="km_menor" className="bg-[#FFFFFF]">Menor kilometraje</option>
              </select>
            </div>

            <button
              onClick={() => {
                setFilters({
                  make: '',
                  model: '',
                  year: '',
                  fuel: '',
                  transmission: '',
                  maxPrice: 0
                });
                setCurrentPage(1);
              }}
              className="text-sky-600 hover:text-blue-300 font-bold flex items-center gap-1 transition-colors"
            >
              <span>Ver todos los vehículos</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Vehicles Cards Grid */}
        {paginatedVehicles.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-3xl p-12 text-center space-y-4">
            <Car size={48} className="mx-auto text-slate-400" />
            <h3 className="text-lg font-bold text-slate-900">No hay vehículos con los filtros seleccionados</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Intenta cambiar los criterios de búsqueda o consulta directamente por nuestro servicio de importación por encargo.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() =>
                  setFilters({
                    make: '',
                    model: '',
                    year: '',
                    fuel: '',
                    transmission: '',
                    maxPrice: 0
                  })
                }
                className="bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold py-2.5 px-5 rounded-full"
              >
                Restablecer filtros
              </button>
              <button
                onClick={() => handleScrollTo('importacion')}
                className="bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold py-2.5 px-5 rounded-full"
              >
                Pedir por encargo
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {paginatedVehicles.map(vehicle => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onSelect={setSelectedVehicle}
                whatsappNumber={messageNumber}
              />
            ))}
          </div>
        )}

        {/* Pagination Navigation */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-12">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FFFFFF] border border-slate-200 text-slate-700 hover:text-slate-900 disabled:opacity-40 transition-colors"
            >
              Anterior
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-9 h-9 rounded-xl text-xs font-bold transition-all ${
                  currentPage === page
                    ? 'bg-amber-400 text-black shadow-md shadow-amber-500/20'
                    : 'bg-[#FFFFFF] border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FFFFFF] border border-slate-200 text-slate-700 hover:text-slate-900 disabled:opacity-40 transition-colors"
            >
              Siguiente
            </button>
          </div>
        )}
      </section>

      {/* 4b. Section: Autos en camino */}
      <section id="seccion-encamino" className="pb-20 max-w-7xl mx-auto px-4 sm:px-8 lg:px-16">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1.5 h-8 bg-sky-500 rounded-full" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Autos en camino
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 mb-8">
          Unidades ya compradas que están llegando de Corea del Sur, Japón y Chile. Reservá la tuya antes de que llegue.
        </p>

        {onTheWayStock.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-3xl p-10 text-center space-y-3">
            <Ship size={40} className="mx-auto text-slate-400" />
            <h3 className="text-base font-bold text-slate-900">Pronto llegan nuevas unidades</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Consultanos por WhatsApp qué autos están en camino o pedí el tuyo por encargo.
            </p>
            <div className="flex justify-center gap-3 pt-1">
              <a
                href={getWhatsAppLink(messageNumber, 'Hola Shery Automotores, quisiera saber qué autos tienen en camino.')}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold py-2.5 px-5 rounded-full"
              >
                Consultar por WhatsApp
              </a>
              <button
                onClick={() => handleScrollTo('importacion')}
                className="bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold py-2.5 px-5 rounded-full"
              >
                Pedir por encargo
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {onTheWayStock.map(vehicle => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onSelect={setSelectedVehicle}
                whatsappNumber={messageNumber}
              />
            ))}
          </div>
        )}
      </section>

      {/* 5. Benefits Trust Strip matching reference bottom */}
      <TrustStrip whatsappNumber={messageNumber} />

      {/* 6. Section: Importación por Pedido */}
      <ImportRequestSection />

      {/* 7. Section: Nosotros */}
      <AboutSection />

      {/* 8. Section: Contacto y Ubicación */}
      <ContactSection config={config} />

      {/* 9. Footer matching reference */}
      <Footer
        config={config}
        onNavigate={handleScrollTo}
      />

      {/* 10. Floating WhatsApp Button */}
      <FloatingWhatsApp numbers={messageNumbers} />

      {/* 11. Vehicle Full Details Modal */}
      <VehicleDetailModal
        vehicle={selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        whatsappNumber={messageNumber}
      />

      {/* 12. Quick Consultation Modal */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#F1F4F9] border border-slate-300 p-6 sm:p-8 rounded-3xl max-w-md w-full space-y-4 text-xs text-slate-900">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Sparkles size={16} className="text-amber-600" />
                <span>Consultar con un Asesor</span>
              </h3>
              <button onClick={() => setIsContactModalOpen(false)} className="text-slate-600 hover:text-slate-900">
                <X size={18} />
              </button>
            </div>
            <p className="text-slate-600">
              Elige cómo deseas comunicarte con Shery Automotores:
            </p>
            <div className="space-y-2 pt-2">
              <a
                href={getWhatsAppLink(config.whatsapp, 'Hola Shery Automotores, quisiera recibir asesoramiento comercial.')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold py-3 px-4 rounded-xl text-xs transition-colors"
              >
                <span>Chatear por WhatsApp</span>
              </a>
              <a
                href={getWhatsAppLink(WHATSAPP_EXTRA.numero, 'Hola Shery Automotores, quisiera recibir asesoramiento comercial.')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold py-3 px-4 rounded-xl text-xs transition-colors"
              >
                <span>WhatsApp {WHATSAPP_EXTRA.etiqueta}</span>
              </a>
              <button
                onClick={() => {
                  setIsContactModalOpen(false);
                  handleScrollTo('contacto');
                }}
                className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold py-3 px-4 rounded-xl text-xs transition-colors"
              >
                <span>Llenar Formulario de Contacto</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
