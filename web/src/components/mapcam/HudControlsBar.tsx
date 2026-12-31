export interface HudControlsBarProps {
  showMission: boolean;
  showCamera: boolean;
  showAnalysis: boolean;
  cleanView: boolean;
  onToggleMission: () => void;
  onToggleCamera: () => void;
  onToggleAnalysis: () => void;
  onToggleCleanView: () => void;
}

function CheckBoxIcon({ checked }: { checked: boolean }) {
  return (
    <span className={`mc-hud-check${checked ? " is-checked" : ""}`} aria-hidden="true">
      {checked ? (
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
          <path d="M2.2 6.2 4.8 8.8 9.8 3.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </span>
  );
}

export function HudControlsBar({
  showMission,
  showCamera,
  showAnalysis,
  cleanView,
  onToggleMission,
  onToggleCamera,
  onToggleAnalysis,
  onToggleCleanView,
}: HudControlsBarProps) {
  return (
    <div className="mc-hud-bar" role="toolbar" aria-label="Kontrol tampilan HUD peta">
      <span className="mc-hud-bar-label">HUD CONTROLS:</span>

      <button
        type="button"
        className={`mc-hud-toggle${showMission ? " is-on" : ""}`}
        aria-pressed={showMission}
        onClick={onToggleMission}
      >
        <CheckBoxIcon checked={showMission} />
        <span>MISI</span>
      </button>

      <button
        type="button"
        className={`mc-hud-toggle${showCamera ? " is-on" : ""}`}
        aria-pressed={showCamera}
        onClick={onToggleCamera}
      >
        <CheckBoxIcon checked={showCamera} />
        <span>KAMERA</span>
      </button>

      <button
        type="button"
        className={`mc-hud-toggle${showAnalysis ? " is-on" : ""}`}
        aria-pressed={showAnalysis}
        onClick={onToggleAnalysis}
      >
        <CheckBoxIcon checked={showAnalysis} />
        <span>ANALISIS</span>
      </button>

      <span className="mc-hud-divider" aria-hidden="true" />

      <button
        type="button"
        className={`mc-hud-clean${cleanView ? " is-active" : ""}`}
        aria-pressed={cleanView}
        onClick={onToggleCleanView}
        title="Sembunyikan atau tampilkan semua panel HUD (Shortcut: H)"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {cleanView ? (
            <>
              <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94" />
              <path d="M1 1l22 22" />
            </>
          ) : (
            <>
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
        <span>CLEAN VIEW (H)</span>
      </button>
    </div>
  );
}
