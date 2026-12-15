import { NavLink } from "react-router-dom";
import { useDroneStore } from "../../store/droneStore";
import { operationsNav, systemNav, type NavItem } from "./navConfig";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const pixhawk = useDroneStore((state) => state.status?.connected ?? false);
  const stale = useDroneStore((state) => state.stale);

  const renderItems = (items: NavItem[]) =>
    items.map((item) => (
      <NavLink key={item.to} to={item.to} end={item.to === "/dashboard"} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`} onClick={onClose}>
        {item.icon}
        <span>{item.label}</span>
      </NavLink>
    ));

  return (
    <aside className={`app-sidebar ${open ? "open" : ""}`}>
      <nav className="nav" aria-label="Navigasi utama">
        <div className="nav-section">Operasi</div>
        {renderItems(operationsNav)}
        <div className="nav-section">Sistem</div>
        {renderItems(systemNav)}
      </nav>
      <div className="sidebar-footer">
        <span className="title">Tautan data</span>
        <div className="row">
          <span>Backend</span>
          <b>{backendOnline ? "online" : "offline"}</b>
        </div>
        <div className="row">
          <span>Pixhawk</span>
          <b>{pixhawk ? "terhubung" : "terputus"}</b>
        </div>
        <div className="row">
          <span>Telemetri</span>
          <b>{stale ? "basi" : "segar"}</b>
        </div>
      </div>
    </aside>
  );
}
