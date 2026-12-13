import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Menu,
  Search,
  Settings,
  X,
} from "lucide-react";
import logo from "@/assets/image.png";
import { DashboardPage } from "./DashboardPage";
import type { DashboardCard, DashboardView } from "./types";
import type { AuthProfile } from "@/auth/auth";

const ROLE_LABELS = {
  admin: "Administrador",
  profesor: "Profesor",
  alumno: "Alumno",
} as const;

type ViewGroup = {
  name: string;
  items: DashboardView[];
};

function groupViews(items: DashboardView[]): ViewGroup[] {
  const groups: ViewGroup[] = [];
  for (const item of items) {
    const groupName = item.group ?? "";
    const existing = groups.find((group) => group.name === groupName);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.push({ name: groupName, items: [item] });
    }
  }
  return groups;
}

export function DashboardShell({
  profile,
  views,
  onSignOut,
  renderViewAction,
  renderViewContent,
  onCardAction,
}: {
  profile: AuthProfile;
  views: DashboardView[];
  onSignOut: () => void;
  renderViewAction?: (viewId: string) => ReactNode;
  renderViewContent?: (viewId: string) => ReactNode;
  onCardAction?: (viewId: string, card: DashboardCard) => void;
}) {
  const [activeViewId, setActiveViewId] = useState(views[0]?.id ?? "inicio");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [headerProfileOpen, setHeaderProfileOpen] = useState(false);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const headerActionsRef = useRef<HTMLDivElement>(null);
  const sidebarProfileRef = useRef<HTMLDivElement>(null);

  const activeView = views.find((view) => view.id === activeViewId) ?? views[0];
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleViews = views.filter((view) => {
    if (!normalizedSearch) return true;
    return (
      view.label.toLocaleLowerCase().includes(normalizedSearch) ||
      (view.group?.toLocaleLowerCase().includes(normalizedSearch) ?? false)
    );
  });
  const groupedVisibleViews = groupViews(visibleViews);
  const pendingViews = views.filter(
    (view) => (view.mode === "table" || view.mode === "cards") && !view.dataConnected,
  );
  const profileName = profile.fullName || profile.email.split("@")[0] || "Usuario";
  const profileInitials = profileName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

  const settingsView = views.find(
    (view) => view.id === "perfil" || view.id === "configuracion" || view.mode === "settings",
  );

  useEffect(() => {
    if (!mobileMenuOpen && !profileMenuOpen && !notificationsOpen && !headerProfileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setProfileMenuOpen(false);
        setNotificationsOpen(false);
        setHeaderProfileOpen(false);
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (headerActionsRef.current && !headerActionsRef.current.contains(target)) {
        setNotificationsOpen(false);
        setHeaderProfileOpen(false);
      }
      if (sidebarProfileRef.current && !sidebarProfileRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileMenuOpen, profileMenuOpen, notificationsOpen, headerProfileOpen]);

  const navigateToView = (id: string) => {
    setActiveViewId(id);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setNotificationsOpen(false);
    setHeaderProfileOpen(false);
  };

  const handleExpandAndSearch = () => {
    setSidebarCollapsed(false);
    window.setTimeout(() => desktopSearchRef.current?.focus(), 60);
  };

  if (!activeView) return null;

  const renderSearchBox = (inputRef?: RefObject<HTMLInputElement | null>) => (
    <div className="sidebar-search">
      <Search aria-hidden="true" />
      <input
        ref={inputRef}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Buscar sección..."
        aria-label="Buscar sección"
      />
      {search.length > 0 && (
        <button
          type="button"
          className="sidebar-search-clear"
          aria-label="Limpiar búsqueda"
          onClick={() => {
            setSearch("");
            inputRef?.current?.focus();
          }}
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const renderNavigation = (groups: ViewGroup[], showTooltips = false) => (
    <nav className="desktop-nav" aria-label="Navegación principal">
      {groups.map((group) => (
        <div key={group.name || "default"} className="nav-group">
          {group.name && <span className="nav-group-label">{group.name}</span>}
          {group.items.map((view) => {
            const Icon = view.icon;
            const isActive = activeView.id === view.id;
            return (
              <button
                key={view.id}
                type="button"
                className={isActive ? "active" : ""}
                aria-current={isActive ? "page" : undefined}
                title={showTooltips ? view.label : undefined}
                onClick={() => navigateToView(view.id)}
              >
                <span className="nav-item-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="nav-item-label">{view.label}</span>
              </button>
            );
          })}
        </div>
      ))}
      {groups.length === 0 && <p className="dashboard-nav-empty">No se encontraron secciones.</p>}
    </nav>
  );

  return (
    <div className={`dashboard-app min-h-screen ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <aside className="desktop-sidebar">
        <div className="school-brand">
          <div className="school-crest">
            <img src={logo} alt="" />
          </div>
          <div className="school-brand-copy">
            <strong>CBT</strong>
            <span>Graef Docs</span>
          </div>
        </div>
        <button
          type="button"
          className="sidebar-collapse-toggle"
          aria-label={sidebarCollapsed ? "Expandir menú" : "Contraer menú"}
          title={sidebarCollapsed ? "Expandir menú" : "Contraer menú"}
          aria-expanded={!sidebarCollapsed}
          onClick={() => {
            setSidebarCollapsed((collapsed) => !collapsed);
            setProfileMenuOpen(false);
          }}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        {sidebarCollapsed ? (
          <button
            type="button"
            className="sidebar-collapsed-search"
            aria-label="Buscar sección"
            title="Buscar sección"
            onClick={handleExpandAndSearch}
          >
            <Search aria-hidden="true" />
          </button>
        ) : (
          renderSearchBox(desktopSearchRef)
        )}
        {renderNavigation(groupedVisibleViews, sidebarCollapsed)}
        <div className="sidebar-profile-wrap" ref={sidebarProfileRef}>
          {profileMenuOpen && (
            <div className="sidebar-profile-popover" role="region" aria-label="Cuenta actual">
              <div className="sidebar-profile-popover-meta">
                <strong>{profileName}</strong>
                <span>{profile.email}</span>
                <small>{ROLE_LABELS[profile.role]}</small>
              </div>
              <button type="button" className="sidebar-signout-action" onClick={onSignOut}>
                <LogOut aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          )}
          <div className="sidebar-profile">
            <button
              type="button"
              className="sidebar-profile-trigger"
              aria-expanded={profileMenuOpen}
              aria-label={`Opciones de cuenta de ${profileName}`}
              title={sidebarCollapsed ? `${profileName} (${ROLE_LABELS[profile.role]})` : undefined}
              onClick={() => setProfileMenuOpen((open) => !open)}
            >
              <span className="avatar">{profileInitials}</span>
              <div className="sidebar-profile-copy">
                <strong>{profileName}</strong>
                <span>{ROLE_LABELS[profile.role]}</span>
              </div>
              <ChevronsUpDown aria-hidden="true" className="sidebar-profile-chevron" />
            </button>
            <button
              type="button"
              className="sidebar-profile-logout"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              onClick={onSignOut}
            >
              <LogOut aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-backdrop"
          aria-label="Cerrar menú"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`mobile-drawer ${mobileMenuOpen ? "open" : ""}`}
        role="dialog"
        aria-modal={mobileMenuOpen || undefined}
        aria-hidden={!mobileMenuOpen}
        aria-label="Menú de navegación"
      >
        <div className="drawer-head">
          <div className="school-brand">
            <div className="school-crest">
              <img src={logo} alt="" />
            </div>
            <div className="school-brand-copy">
              <strong>CBT</strong>
              <span>Graef Docs</span>
            </div>
          </div>
          <button type="button" aria-label="Cerrar menú" onClick={() => setMobileMenuOpen(false)}>
            <X />
          </button>
        </div>
        {renderSearchBox()}
        {renderNavigation(groupedVisibleViews)}
        <div className="sidebar-profile mobile-drawer-profile">
          <div className="sidebar-profile-trigger static">
            <span className="avatar">{profileInitials}</span>
            <div className="sidebar-profile-copy">
              <strong>{profileName}</strong>
              <span>{ROLE_LABELS[profile.role]}</span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-profile-logout"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            onClick={onSignOut}
          >
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <button
            type="button"
            className="menu-button"
            aria-label="Abrir menú"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu />
          </button>
          <div className="dashboard-header-title">{activeView.label}</div>
          <div className="header-actions" ref={headerActionsRef}>
            <div className="notification-wrap">
              <button
                type="button"
                className={`notification-button ${notificationsOpen ? "active" : ""}`}
                aria-label={`Ver secciones pendientes (${pendingViews.length})`}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  setHeaderProfileOpen(false);
                }}
              >
                <Bell aria-hidden="true" />
                {pendingViews.length > 0 && <span>{pendingViews.length}</span>}
              </button>
              {notificationsOpen && (
                <div
                  className="notification-popover"
                  role="region"
                  aria-label="Secciones pendientes"
                >
                  <div className="notification-popover-head">
                    <strong>Secciones pendientes</strong>
                    <span className="notification-popover-count">{pendingViews.length}</span>
                  </div>
                  {pendingViews.length > 0 ? (
                    <ul className="notification-list">
                      {pendingViews.map((view) => (
                        <li key={view.id}>
                          <button
                            type="button"
                            className="notification-item"
                            onClick={() => navigateToView(view.id)}
                          >
                            <span className="notification-item-dot" aria-hidden="true" />
                            <span>{view.label}</span>
                            <ChevronRight aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Todas las secciones están conectadas.</p>
                  )}
                </div>
              )}
            </div>
            <div className="header-profile-wrap">
              <button
                type="button"
                className={`profile-button ${headerProfileOpen ? "active" : ""}`}
                onClick={() => {
                  setHeaderProfileOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
                aria-expanded={headerProfileOpen}
                aria-label={`Cuenta de ${profileName}`}
              >
                <span className="avatar">{profileInitials}</span>
                <span className="profile-copy">
                  <strong>{profileName}</strong>
                  <small>{ROLE_LABELS[profile.role]}</small>
                </span>
                <ChevronDown aria-hidden="true" className="profile-button-chevron" />
              </button>
              {headerProfileOpen && (
                <div className="header-profile-popover" role="region" aria-label="Menú de cuenta">
                  <div className="header-profile-summary">
                    <span className="avatar">{profileInitials}</span>
                    <div>
                      <strong>{profileName}</strong>
                      <span>{profile.email}</span>
                      <small>{ROLE_LABELS[profile.role]}</small>
                    </div>
                  </div>
                  <div className="header-profile-divider" />
                  {settingsView && (
                    <button
                      type="button"
                      className="header-profile-action"
                      onClick={() => navigateToView(settingsView.id)}
                    >
                      <Settings aria-hidden="true" />
                      <span>{settingsView.label}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="header-profile-action is-danger"
                    onClick={onSignOut}
                  >
                    <LogOut aria-hidden="true" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <DashboardPage
          view={activeView}
          onNavigate={navigateToView}
          action={renderViewAction?.(activeView.id)}
          content={renderViewContent?.(activeView.id)}
          onCardAction={(card) => onCardAction?.(activeView.id, card)}
        />
      </main>

      <nav className="mobile-bottom-nav" aria-label="Acceso rápido">
        {views.slice(0, 4).map((view) => {
          const Icon = view.icon;
          return (
            <button
              type="button"
              key={view.id}
              className={activeView.id === view.id ? "active" : ""}
              aria-current={activeView.id === view.id ? "page" : undefined}
              onClick={() => navigateToView(view.id)}
            >
              <Icon aria-hidden="true" />
              <span>{view.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
