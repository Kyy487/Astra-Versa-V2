import { Link } from 'react-router-dom';
import { TEAM_MEMBERS, type TeamMember } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { playModalBlip, playStageBlip } from '../../utils/tacticalAudio';

export function TeamSection() {
  const setSelectedMemberId = useMissionStore((s) => s.setSelectedMemberId);

  if (TEAM_MEMBERS.length === 0) {
    return (
      <div className="pointer-events-auto border-l-2 border-slate-600 bg-[#0c1018]/92 p-5 text-center">
        <p className="font-display text-base font-semibold text-slate-100">
          Daftar personel Astra Versa belum diisi.
        </p>
        <p className="font-hud mt-2 text-xs text-slate-300">
          Tambahkan data anggota pada array TEAM_MEMBERS di src/data/content.ts.
        </p>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto w-full max-w-4xl">
      <div className="mb-3.5 flex flex-col justify-between gap-1 border-b border-slate-800/80 pb-2.5 sm:flex-row sm:items-end">
        <div>
          <p className="font-hud text-[10px] tracking-widest text-amber-300">
            BABAK 05 / PERSONEL DIVISI
          </p>
          <h2 className="font-display mt-0.5 text-xl font-bold tracking-tight text-slate-50 sm:text-2xl">
            Tim Astra Versa Lab I-Will
          </h2>
        </div>
        <p className="font-hud text-[10px] text-slate-300">
          Klik kartu personel untuk melihat detail peran
        </p>
      </div>

      {/* Editorial varied-hierarchy grid sized cleanly for 1280x720 and 1366x768 */}
      <div className="grid max-h-[calc(100dvh-13rem)] grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
        {TEAM_MEMBERS.map((member: TeamMember) => {
          const isLead = Boolean(member.lead);
          return (
            <button
              key={member.id}
              type="button"
              data-member-trigger={member.id}
              onClick={() => {
                playModalBlip(true);
                setSelectedMemberId(member.id);
              }}
              className={`viewfinder-ticks group flex flex-col justify-between border-l-2 text-left transition-colors ${
                isLead
                  ? 'border-amber-400/85 bg-[#0e131e]/92 p-3.5 hover:bg-[#131a29]/95 sm:col-span-2 lg:col-span-2'
                  : 'border-slate-700 bg-[#0b0f17]/90 p-3 hover:border-slate-400 hover:bg-[#111724]/95'
              }`}
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`font-hud flex h-9 w-9 shrink-0 items-center justify-center border text-[11px] font-semibold ${
                      isLead
                        ? 'border-amber-400/70 bg-amber-500/10 text-amber-200'
                        : 'border-slate-600/70 bg-slate-800/50 text-slate-200'
                    }`}
                    aria-hidden="true"
                  >
                    {member.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="font-hud truncate text-[9px] tracking-widest text-slate-400">
                      {member.callsign} / {member.cohort}
                    </div>
                    <div className="font-display truncate text-sm font-semibold text-slate-50 group-hover:text-amber-200">
                      {member.name}
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-[11px] font-medium text-slate-200">
                  {member.role}
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-400">
                  {member.responsibility}
                </p>
              </div>

              <div className="font-hud mt-2.5 flex items-center justify-between border-t border-slate-800/90 pt-1.5 text-[9px] tracking-wider text-slate-400">
                <span className="truncate">{member.division}</span>
                <span className="ml-2 shrink-0 text-amber-300 group-hover:underline">DETAIL</span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
        <p className="font-hud text-[10px] tracking-wider text-slate-400">
          SISTEM KENDALI TERPADU // ASTRA VERSA GROUND CONTROL STATION
        </p>
        <Link
          to="/dashboard"
          onClick={() => playStageBlip()}
          className="font-hud inline-flex items-center gap-2 border border-amber-400/90 bg-amber-500/15 px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-amber-100 transition-colors hover:border-slate-100 hover:bg-slate-100 hover:text-slate-950"
        >
          <span className="inline-block h-1.5 w-1.5 bg-[#E61919]" aria-hidden="true" />
          <span>BUKA GCS / DASHBOARD</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </div>
  );
}
