import { ACTS } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { playStageBlip } from '../../utils/tacticalAudio';

export function StageNavigator() {
  const activeAct = useMissionStore((s) => s.activeAct);
  const jumpToAct = useMissionStore((s) => s.jumpToAct);

  const handleSelectStage = (index: number) => {
    playStageBlip();
    jumpToAct(index);
  };

  return (
    <nav
      aria-label="Navigasi 5 babak misi Astra Versa"
      className="pointer-events-auto"
    >
      {/* Desktop open-frame avionics checklist anchored at bottom-left with subtle frosted readability scrim */}
      <ol className="font-hud hidden w-[216px] flex-col gap-0.5 border border-slate-800/55 border-l-slate-600/80 bg-slate-950/55 py-1.5 pr-2 pl-2 backdrop-blur-[2px] sm:flex">
        {ACTS.map((act) => {
          const isActive = act.index === activeAct;
          const isDone = act.index < activeAct;
          const stateLabel = isActive ? 'ACTIVE' : isDone ? 'DONE' : 'WAIT';

          return (
            <li key={act.code}>
              <button
                type="button"
                onClick={() => handleSelectStage(act.index)}
                aria-current={isActive ? 'step' : undefined}
                className={`flex min-h-[30px] w-full items-center justify-between gap-3 border-l-2 px-2 py-0.5 text-left text-[11px] tracking-wider transition-colors ${
                  isActive
                    ? 'border-amber-400 bg-slate-100/8 text-slate-50'
                    : isDone
                      ? 'border-transparent text-slate-300 hover:border-slate-500 hover:bg-slate-100/5'
                      : 'border-transparent text-slate-400 hover:border-slate-600 hover:bg-slate-100/5 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`font-semibold ${
                      isActive ? 'text-amber-300' : isDone ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {act.code}
                  </span>
                  <span>{act.shortLabel}</span>
                </span>
                <span
                  className={`text-[9px] font-semibold tracking-widest ${
                    isActive
                      ? 'text-amber-300'
                      : isDone
                        ? 'text-slate-300'
                        : 'text-slate-500'
                  }`}
                >
                  {stateLabel}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Mobile compact horizontal bar with 44px touch targets */}
      <ol className="font-hud flex items-center gap-1 border border-slate-800 bg-[#07090e]/90 p-1 sm:hidden">
        {ACTS.map((act) => {
          const isActive = act.index === activeAct;
          const isDone = act.index < activeAct;
          return (
            <li key={act.code}>
              <button
                type="button"
                onClick={() => handleSelectStage(act.index)}
                aria-current={isActive ? 'step' : undefined}
                aria-label={`Babak ${act.code}: ${act.shortLabel}`}
                className={`flex h-11 min-w-[44px] flex-col items-center justify-center border-b-2 px-2 text-[10px] transition-colors ${
                  isActive
                    ? 'border-amber-400 bg-slate-100/8 text-amber-200'
                    : isDone
                      ? 'border-slate-600 text-slate-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="font-semibold">{act.code}</span>
                <span className="text-[8px] tracking-wider">
                  {isActive ? 'ACT' : isDone ? 'OK' : 'WAIT'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
