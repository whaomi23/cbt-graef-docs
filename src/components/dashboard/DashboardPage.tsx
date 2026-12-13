import { useState, type ReactNode } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  FileSearch,
  FolderCheck,
  GraduationCap,
  IdCard,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { IconBadge, TONES } from "@/components/site/Section";
import { OverviewCharts } from "./OverviewCharts";
import type { DashboardCard, DashboardView } from "./types";

function ClockIcon3D() {
  return (
    <svg className="dashboard-clock-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11.25" cy="11.25" r="8.25" fill="#a8efc5" stroke="#59c99a" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="8.25" fill="#1b4a45" stroke="#79efba" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="6.75" fill="#153934" stroke="#b8f7d2" strokeOpacity=".5" />
      <path
        d="M12 7.8V12l3.15 2"
        stroke="#ecfff5"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.25" fill="#8cf2bd" stroke="#eafff3" strokeWidth=".5" />
      <path
        d="M12 3.75v1.7M12 18.55v1.7M3.75 12h1.7M18.55 12h1.7"
        stroke="#baf8d4"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <ellipse
        cx="9.7"
        cy="8.2"
        rx="3.1"
        ry="1.15"
        fill="white"
        fillOpacity=".13"
        transform="rotate(-35 9.7 8.2)"
      />
    </svg>
  );
}

function getDetailIcon(icon: DashboardCard["details"][number]["icon"]): LucideIcon | null {
  switch (icon) {
    case "book":
      return BookOpen;
    case "calendar":
      return CalendarDays;
    case "folder-check":
      return FolderCheck;
    case "graduation-cap":
      return GraduationCap;
    case "id-card":
      return IdCard;
    case "mail":
      return Mail;
    case "map-pin":
      return MapPin;
    case "phone":
      return Phone;
    case "shield":
      return ShieldCheck;
    case "users":
      return Users;
    case "user":
      return UserRound;
    default:
      return null;
  }
}

function DashboardPersonCard({
  card,
  icon: Icon,
  onCardAction,
}: {
  card: DashboardCard;
  icon: LucideIcon;
  onCardAction?: ((card: DashboardCard) => void) | undefined;
}) {
  const [expanded, setExpanded] = useState(false);
  const tone = card.status?.tone ?? "mint";
  const isCollapsed = Boolean(card.collapsible) && !expanded;

  return (
    <article
      className={`dashboard-person-card group ${TONES[tone]} ${expanded ? "is-expanded" : ""}`}
      role="listitem"
    >
      <header className="dashboard-person-card-header">
        {card.avatar ? (
          card.avatar.url ? (
            <span className="dashboard-person-avatar">
              <img src={card.avatar.url} alt="" loading="lazy" />
            </span>
          ) : (
            <span className="dashboard-person-avatar is-initials icon-3d" aria-hidden="true">
              {card.avatar.initials || "?"}
            </span>
          )
        ) : (
          <IconBadge tone={tone} size="md">
            <Icon />
          </IconBadge>
        )}
        <div>
          <h4>{card.title}</h4>
          <span>{card.subtitle}</span>
        </div>
        {card.status && (
          <span className={`dashboard-person-status ${TONES[card.status.tone]}`}>
            {card.status.label}
          </span>
        )}
        {card.pendingCount ? (
          <span
            className="dashboard-person-bell"
            title={
              card.pendingCount === 1 ? "1 dato pendiente" : `${card.pendingCount} datos pendientes`
            }
            aria-label={
              card.pendingCount === 1 ? "1 dato pendiente" : `${card.pendingCount} datos pendientes`
            }
          >
            <Bell aria-hidden="true" />
            <span className="dashboard-person-bell-count">{card.pendingCount}</span>
          </span>
        ) : null}
        {card.collapsible && (
          <button
            type="button"
            className="dashboard-person-toggle"
            aria-expanded={expanded}
            aria-label={expanded ? `Ocultar datos de ${card.title}` : `Ver datos de ${card.title}`}
            onClick={() => setExpanded((value) => !value)}
          >
            <ChevronDown aria-hidden="true" />
          </button>
        )}
      </header>
      <dl className="dashboard-person-details" hidden={isCollapsed}>
        {card.details.map((detail) => {
          const DetailIcon = getDetailIcon(detail.icon);
          return (
            <div key={detail.label} className={detail.fullSpan ? "full-span" : undefined}>
              <dt>
                {detail.icon === "clock" ? (
                  <ClockIcon3D />
                ) : DetailIcon ? (
                  <DetailIcon aria-hidden="true" className="detail-icon" />
                ) : null}
                {detail.label}
              </dt>
              <dd>{detail.value || "—"}</dd>
            </div>
          );
        })}
      </dl>
      {card.actionLabel && (
        <button
          type="button"
          className="dashboard-action-button dashboard-person-action"
          disabled={card.actionDisabled}
          onClick={() => onCardAction?.(card)}
        >
          {card.actionLabel}
        </button>
      )}
    </article>
  );
}

export function DashboardPage({
  view,
  onNavigate,
  action,
  content,
  onCardAction,
}: {
  view: DashboardView;
  onNavigate: (id: string) => void;
  action?: ReactNode;
  content?: ReactNode;
  onCardAction?: (card: DashboardCard) => void;
}) {
  return (
    <div className="dashboard-content">
      <section className="welcome-panel dashboard-view-heading">
        <div>
          <p>CBT Graef Docs</p>
          <h1>{view.label}</h1>
          <em>{view.description}</em>
        </div>
        <IconBadge tone="lime" size="lg" className="welcome-badge">
          <view.icon />
        </IconBadge>
      </section>

      {view.metrics && (
        <section className="stats-grid" aria-label={`Resumen de ${view.label}`}>
          {view.metrics.map((metric) => (
            <article className={`stat-card group ${TONES[metric.tone]}`} key={metric.label}>
              <IconBadge tone={metric.tone} size="lg" className="stat-icon">
                <metric.icon />
              </IconBadge>
              <div className="stat-copy">
                <strong>{metric.value ?? "—"}</strong>
                <span>{metric.label}</span>
                <small>{metric.detail ?? "Al conectar los datos"}</small>
              </div>
            </article>
          ))}
        </section>
      )}

      {view.mode === "overview" && (
        <>
          {view.charts && view.charts.length > 0 && <OverviewCharts charts={view.charts} />}
          <section className="dashboard-card dashboard-shortcuts">
            <div className="card-title">
              <div>
                <FileSearch />
                <h3>Accesos de esta sección</h3>
              </div>
            </div>
            <div className="dashboard-shortcut-grid">
              {view.shortcuts?.map((shortcut) => (
                <button
                  type="button"
                  className="dashboard-shortcut"
                  key={shortcut.targetId}
                  onClick={() => onNavigate(shortcut.targetId)}
                >
                  <IconBadge tone={shortcut.tone} size="md" className="dashboard-shortcut-icon">
                    <shortcut.icon />
                  </IconBadge>
                  <span className="dashboard-shortcut-copy">
                    <strong>{shortcut.label}</strong>
                    <small>{shortcut.description}</small>
                  </span>
                </button>
              ))}
            </div>
            {!view.charts?.length && (
              <p className="dashboard-data-note">
                Esta vista es la interfaz inicial. Las cifras y registros aparecerán cuando se
                conecte cada sección a Supabase.
              </p>
            )}
          </section>
        </>
      )}

      {(view.mode === "table" || view.mode === "cards" || view.mode === "settings") && (
        <section className="dashboard-card dashboard-data-card">
          <div className="card-title">
            <div>
              <view.icon />
              <h3>
                {view.id === "mi-credencial"
                  ? view.label
                  : view.mode === "settings"
                    ? "Preferencias"
                    : `Listado de ${view.label.toLowerCase()}`}
              </h3>
            </div>
            <div className="dashboard-card-actions">
              <span className={`dashboard-pending-badge ${view.dataConnected ? "connected" : ""}`}>
                {view.isLoading
                  ? "Cargando"
                  : view.dataConnected
                    ? "Conectado"
                    : "Datos por conectar"}
              </span>
              {action}
            </div>
          </div>
          {view.dataNotice && (
            <p className="dashboard-data-notice" role="alert">
              {view.dataNotice}
            </p>
          )}
          {view.mode === "table" && view.columns && !content && (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    {view.columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.isLoading ? (
                    <tr>
                      <td colSpan={view.columns.length}>
                        <div className="dashboard-empty-state" role="status">
                          Cargando registros...
                        </div>
                      </td>
                    </tr>
                  ) : view.dataError ? (
                    <tr>
                      <td colSpan={view.columns.length}>
                        <div className="dashboard-empty-state dashboard-error-state" role="alert">
                          <strong>No se pudieron cargar los registros</strong>
                          <span>{view.dataError}</span>
                        </div>
                      </td>
                    </tr>
                  ) : view.rows?.length ? (
                    view.rows.map((row, rowIndex) => (
                      <tr key={`${row[0] ?? "row"}-${rowIndex}`}>
                        {view.columns?.map((column, columnIndex) => (
                          <td key={`${column}-${columnIndex}`}>{row[columnIndex] || "—"}</td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={view.columns.length}>
                        <div className="dashboard-empty-state">
                          <IconBadge tone="signal" size="md">
                            <FileSearch />
                          </IconBadge>
                          <strong>{view.emptyTitle ?? "Aún no hay registros para mostrar"}</strong>
                          <span>
                            {view.emptyDescription ??
                              "La tabla está preparada; los registros aparecerán al conectarla a Supabase."}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {view.mode === "cards" && !content && (
            <div
              className={`dashboard-person-grid ${view.cardsSingleColumn ? "single-column" : ""} ${view.id === "profesores" ? "teacher-grid" : ""} ${view.id === "materias" ? "schedule-grid" : ""} ${view.id === "grupos" ? "group-grid" : ""} ${view.id === "carreras" ? "career-grid" : ""}`}
              role="list"
              aria-label={`${view.label} registrados`}
            >
              {view.isLoading ? (
                <div className="dashboard-empty-state" role="status">
                  Cargando registros...
                </div>
              ) : view.dataError ? (
                <div className="dashboard-empty-state dashboard-error-state" role="alert">
                  <strong>No se pudieron cargar los registros</strong>
                  <span>{view.dataError}</span>
                </div>
              ) : view.cards?.length ? (
                view.cards.map((card) => (
                  <DashboardPersonCard
                    card={card}
                    icon={view.icon}
                    onCardAction={onCardAction}
                    key={card.id}
                  />
                ))
              ) : (
                <div className="dashboard-empty-state">
                  <IconBadge tone="signal" size="md">
                    <FileSearch />
                  </IconBadge>
                  <strong>{view.emptyTitle ?? "Aún no hay registros para mostrar"}</strong>
                  <span>
                    {view.emptyDescription ??
                      "Los registros aparecerán cuando se conecte esta sección a Supabase."}
                  </span>
                </div>
              )}
            </div>
          )}
          {view.mode === "settings" &&
            (content ?? (
              <div className="dashboard-empty-state dashboard-settings-state">
                <IconBadge tone="signal" size="md">
                  <FileSearch />
                </IconBadge>
                <strong>Preferencias de {view.label.toLowerCase()}</strong>
                <span>
                  {view.description} Esta configuración estará disponible al conectar los servicios.
                </span>
              </div>
            ))}
          {content && view.mode !== "settings" && content}
        </section>
      )}
    </div>
  );
}
