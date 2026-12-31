import { useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import { exitNavItem, primaryRailNav, settingsNavItem } from "./navConfig";

export interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      {open ? <div className="gcs-sidebar-backdrop" onClick={onClose} aria-hidden="true" /> : null}
      <aside id="gcs-sidebar" className={`gcs-sidebar${open ? " is-open" : ""}`} aria-label="Navigasi utama GCS">
        <nav className="gcs-rail-nav" aria-label="Modul operasi">
          <div className="gcs-rail-group">
            {primaryRailNav.map((item) => (
              <div key={item.to} className="gcs-rail-slot">
                <NavLink
                  to={item.to}
                  end={item.to === "/dashboard"}
                  aria-label={item.label}
                  className={({ isActive }) => `gcs-rail-link${isActive ? " is-active" : ""}`}
                  onClick={onClose}
                >
                  <span className="gcs-rail-icon">{item.icon}</span>
                  <span className="gcs-rail-label">{item.label}</span>
                  <span className="gcs-rail-tooltip" role="tooltip">
                    {item.label}
                  </span>
                </NavLink>
              </div>
            ))}
          </div>

          <div className="gcs-rail-bottom">
            <div className="gcs-rail-slot">
              <NavLink
                to={settingsNavItem.to}
                aria-label={settingsNavItem.label}
                className={({ isActive }) => `gcs-rail-link${isActive ? " is-active" : ""}`}
                onClick={onClose}
              >
                <span className="gcs-rail-icon">{settingsNavItem.icon}</span>
                <span className="gcs-rail-label">{settingsNavItem.label}</span>
                <span className="gcs-rail-tooltip" role="tooltip">
                  {settingsNavItem.label}
                </span>
              </NavLink>
            </div>

            <div className="gcs-rail-slot">
              <Link
                to={exitNavItem.to}
                aria-label={exitNavItem.label}
                className="gcs-rail-link gcs-rail-exit"
                onClick={onClose}
              >
                <span className="gcs-rail-icon">{exitNavItem.icon}</span>
                <span className="gcs-rail-label">Keluar</span>
                <span className="gcs-rail-tooltip" role="tooltip">
                  {exitNavItem.label}
                </span>
              </Link>
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
