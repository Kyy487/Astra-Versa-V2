import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { operationsNav, systemNav, type NavItem } from "./navConfig";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={open ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6"} />
    </svg>
  );
}

const iconHelp = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.8 2.8 0 0 1 5.1 1.5c0 1.8-1.8 2.3-2.6 3.3-.4.5-.5.9-.5 1.7" />
    <circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);

function Group({ label, items, onClose }: { label: string; items: NavItem[]; onClose: () => void }) {
  return (
    <div className="command-sidebar-group">
      <span className="command-sidebar-section">{label}</span>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/dashboard"}
          title={item.label}
          aria-label={item.label}
          className={({ isActive }) => `command-nav-link${isActive ? " active" : ""}`}
          onClick={onClose}
        >
          <span className="command-nav-icon">{item.icon}</span>
          <span className="command-sidebar-label">{item.label}</span>
        </NavLink>
      ))}
    </div>
  );
}

export function CommandSidebar({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  useEffect(() => {
    if (!helpOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHelpOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [helpOpen]);

  return (
    <aside className={`command-sidebar${open ? " open" : ""}`} aria-label="Navigasi dashboard">
      <div className="command-sidebar-head">
        <button
          type="button"
          className="command-sidebar-toggle"
          onClick={onToggle}
          aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
          aria-expanded={open}
          aria-controls="command-sidebar-nav"
        >
          <Chevron open={open} />
        </button>
      </div>
      <nav id="command-sidebar-nav" className="command-sidebar-nav" aria-label="Navigasi utama">
        <Group label="OPERASI" items={operationsNav} onClose={onClose} />
        <span className="command-sidebar-divider" aria-hidden />
        <Group label="SISTEM" items={systemNav} onClose={onClose} />
        <span className="command-sidebar-divider command-sidebar-divider-bottom" aria-hidden />
        <button
          type="button"
          className="command-nav-link command-nav-help"
          title="Bantuan"
          aria-label="Bantuan"
          aria-haspopup="dialog"
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen((v) => !v)}
        >
          <span className="command-nav-icon">{iconHelp}</span>
          <span className="command-sidebar-label">Bantuan</span>
        </button>
      </nav>
      {helpOpen ? (
        <div className="command-help-pop" role="dialog" aria-label="Bantuan singkat">
          <div className="command-help-pop-head">
            <strong>Bantuan Singkat</strong>
            <button type="button" className="command-help-pop-close" aria-label="Tutup bantuan" onClick={() => setHelpOpen(false)}>×</button>
          </div>
          <ul className="command-help-pop-list">
            <li>Tahan tombol <b>DROP</b> 1,5 detik untuk menjatuhkan benih.</li>
            <li>Shortcut: tahan <b>Space</b> 1,5 detik (Dashboard / Drop Benih / Peta) saat tidak sedang mengetik.</li>
            <li>Tombol darurat merah menghentikan thruster (`thruster-stop`).</li>
            <li>Data yang belum tersedia ditampilkan sebagai <b>--</b>.</li>
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
