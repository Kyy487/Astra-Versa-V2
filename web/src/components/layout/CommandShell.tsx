import { useState, type ReactNode } from "react";
import { Topbar } from "./Topbar";
import { Sidebar } from "./Sidebar";
import "./CommandShell.css";

type LegacyNavItem = { to: string; label: string; end?: boolean };

export interface CommandShellProps {
  contextTitle: string;
  contextSub?: ReactNode;
  navItems?: LegacyNavItem[];
  children: ReactNode;
  overlay?: ReactNode;
  mainClassName?: string;
  onEmergencyStop?: () => void;
}

export function CommandShell({
  contextTitle,
  contextSub,
  children,
  overlay,
  mainClassName = "",
  onEmergencyStop,
}: CommandShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="gcs-shell">
      <Topbar
        contextTitle={contextTitle}
        contextSub={contextSub}
        menuOpen={sidebarOpen}
        onMenuClick={() => setSidebarOpen((prev) => !prev)}
        onEmergencyStop={onEmergencyStop}
      />
      <div className="gcs-body">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className={`gcs-main${mainClassName ? ` ${mainClassName}` : ""}`}>
          {children}
        </main>
      </div>
      {overlay}
    </div>
  );
}
