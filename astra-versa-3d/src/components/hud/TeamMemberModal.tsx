import { useEffect, useRef } from 'react';
import { TEAM_MEMBERS } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { playModalBlip } from '../../utils/tacticalAudio';

export function TeamMemberModal() {
  const selectedMemberId = useMissionStore((s) => s.selectedMemberId);
  const setSelectedMemberId = useMissionStore((s) => s.setSelectedMemberId);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastIdRef = useRef<string | null>(null);

  const member = TEAM_MEMBERS.find((m) => m.id === selectedMemberId) ?? null;

  const handleClose = () => {
    playModalBlip(false);
    setSelectedMemberId(null);
  };

  useEffect(() => {
    if (selectedMemberId) {
      lastIdRef.current = selectedMemberId;
      closeButtonRef.current?.focus();

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          playModalBlip(false);
          setSelectedMemberId(null);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }

    if (lastIdRef.current) {
      const trigger = document.querySelector<HTMLButtonElement>(
        `[data-member-trigger="${lastIdRef.current}"]`
      );
      trigger?.focus();
      lastIdRef.current = null;
    }
    return undefined;
  }, [selectedMemberId, setSelectedMemberId]);

  if (!member) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060a]/76 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      {/* Compact single-screen glassmorphism detail modal (no internal scrollbar) */}
      <div className="viewfinder-ticks w-full max-w-lg overflow-hidden rounded-md border border-slate-600/50 bg-[#0c1018]/82 p-5 shadow-2xl backdrop-blur-md sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-700/75 pb-3.5">
          <div className="flex items-center gap-3.5">
            <div
              className="font-hud flex h-12 w-12 shrink-0 items-center justify-center border border-amber-400/70 bg-amber-500/10 text-sm font-semibold text-amber-200"
              aria-hidden="true"
            >
              {member.initials}
            </div>
            <div>
              <div className="font-hud text-[11px] tracking-widest text-amber-300">
                {member.callsign} / {member.division}
              </div>
              <h3
                id="team-modal-title"
                className="font-display mt-0.5 text-xl font-bold text-slate-50"
              >
                {member.name}
              </h3>
              <p className="text-xs font-medium text-slate-300">
                {member.role} ({member.cohort})
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Tutup detail personel"
            className="font-hud flex min-h-[40px] min-w-[40px] items-center justify-center border border-slate-600/80 bg-slate-900/70 px-2.5 text-xs text-slate-200 transition-colors hover:border-amber-400 hover:text-amber-200"
          >
            ESC
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <div className="font-hud text-[10px] tracking-widest text-slate-400">
              TANGGUNG JAWAB SUBSISTEM
            </div>
            <p className="mt-1 text-sm leading-relaxed text-slate-100">
              {member.responsibility}
            </p>
          </div>

          <div>
            <div className="font-hud text-[10px] tracking-widest text-slate-400">
              FOKUS MODUL TEKNIS
            </div>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {member.focusModules.map((mod) => (
                <li
                  key={mod}
                  className="font-hud border border-slate-600/70 bg-slate-800/55 px-2.5 py-1 text-[11px] text-slate-100"
                >
                  {mod}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-700/75 pt-3">
            <span className="font-hud text-[10px] text-slate-400">
              {member.contactNote}
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="font-hud min-h-[38px] shrink-0 border border-amber-400/80 bg-amber-500/12 px-3.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/22"
            >
              Tutup Panel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
