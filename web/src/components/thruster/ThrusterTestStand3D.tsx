import { useLayoutEffect, useRef, useState } from 'react';
import type { TestTarget } from '../../types';

interface MotorInfo {
  id: number;
  percent: number;
  pwm: number | null;
  hasData: boolean;
}

interface Props {
  selected: TestTarget;
  testing: boolean;
  onSelect: (target: TestTarget) => void;
  motors: MotorInfo[];
}

type Side = 'left' | 'right';

interface MotorNode {
  id: number;
  label: string;
  ringLeft: number;
  ringTop: number;
  pillSide: Side;
  pillLeft?: number;
  pillRight?: number;
  pillTop: number;
  dir: 1 | -1;
}

const MOTOR_NODES: readonly MotorNode[] = [
  { id: 3, label: 'M3 (CW)', ringLeft: 30.5, ringTop: 38.5, pillSide: 'left', pillLeft: 3, pillTop: 13, dir: -1 },
  { id: 2, label: 'M2 (CCW)', ringLeft: 48.5, ringTop: 47.5, pillSide: 'left', pillLeft: 3, pillTop: 53, dir: 1 },
  { id: 1, label: 'M1 (CCW)', ringLeft: 55.5, ringTop: 37.5, pillSide: 'right', pillRight: 3, pillTop: 12, dir: 1 },
  { id: 4, label: 'M4 (CW)', ringLeft: 77.5, ringTop: 42.5, pillSide: 'right', pillRight: 3, pillTop: 49, dir: -1 },
];

const SEEDER = { ringLeft: 53, ringTop: 57.5, pillSide: 'right' as const, pillRight: 6, pillTop: 80 };

type Line = { x1: number; y1: number; x2: number; y2: number; key: string; active: boolean };

function isSelected(selected: TestTarget, id: number): boolean {
  return selected === `motor_${id}` || selected === 'all_motors';
}

export function ThrusterTestStand3D({ selected, testing, onSelect, motors }: Props) {
  const byId = new Map(motors.map((m) => [m.id, m]));
  const seederSelected = selected === 'seeder';
  const seederActive = testing && seederSelected;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ringRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lines, setLines] = useState<Line[]>([]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const calc = () => {
      const s = stage.getBoundingClientRect();
      if (!s.width || !s.height) return;
      const next: Line[] = [];
      const add = (key: string, active: boolean) => {
        const ring = ringRefs.current[key];
        const pill = pillRefs.current[key];
        if (!ring || !pill) return;
        const r = ring.getBoundingClientRect();
        const p = pill.getBoundingClientRect();
        const rcx = r.left + r.width / 2 - s.left;
        const rcy = r.top + r.height / 2 - s.top;
        const pr = p.left - s.left;
        const pl = p.left + p.width - s.left;
        const py = p.top + p.height / 2 - s.top;
        // connect to pill edge facing the ring
        const toLeftSide = rcx < pr + p.width / 2;
        const px = toLeftSide ? pr : pl;
        const dx = px - rcx;
        const dy = py - rcy;
        const len = Math.hypot(dx, dy) || 1;
        const radius = r.width / 2;
        next.push({
          key,
          active,
          x1: ((rcx + (dx / len) * radius) / s.width) * 100,
          y1: ((rcy + (dy / len) * radius) / s.height) * 100,
          x2: (px / s.width) * 100,
          y2: (py / s.height) * 100,
        });
      };
      MOTOR_NODES.forEach((m) => add(`m${m.id}`, isSelected(selected, m.id)));
      add('seeder', seederSelected);
      setLines(next);
    };

    calc();
    const ro = new ResizeObserver(() => calc());
    ro.observe(stage);
    window.addEventListener('resize', calc);
    return () => { ro.disconnect(); window.removeEventListener('resize', calc); };
  }, [selected, seederSelected]);

  return (
    <div className="tts3d-wrap">
      <div className="tts-photo-stage" ref={stageRef}>
        <img
          src="/assets/trusther.png"
          alt="Drone Astra Versa pada test stand"
          className="tts-photo"
          draggable={false}
        />

        <svg className="tts-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map((l) => (
            <line
              key={l.key}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={l.active ? '#4D7C5B' : 'rgba(71,85,105,0.75)'}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        {MOTOR_NODES.map((m) => {
          const active = isSelected(selected, m.id);
          const motor = byId.get(m.id);
          const spinning = testing && active;
          const speed = Math.max(0, Math.min(100, motor?.percent ?? (spinning ? 30 : 0)));
          const dur = Math.max(0.18, 1.1 - (speed / 100) * 0.9);
          const ringStyle = {
            animation: spinning ? `${m.dir === 1 ? 'avSpinCW' : 'avSpinCCW'} ${dur}s linear infinite` : 'none',
          } as const;
          const pillStyle = m.pillSide === 'left'
            ? { left: `${m.pillLeft}%`, top: `${m.pillTop}%` }
            : { right: `${m.pillRight}%`, top: `${m.pillTop}%` };

          return (
            <div key={m.id} className={`tts-node ${active ? 'is-active' : ''} ${spinning ? 'is-spinning' : ''}`}>
              <button
                type="button"
                className="tts-hit"
                style={{ left: `${m.ringLeft}%`, top: `${m.ringTop}%` }}
                aria-label={`Pilih ${m.label}`}
                aria-pressed={active}
                onClick={() => onSelect(`motor_${m.id}` as TestTarget)}
              >
                <span className="tts-ring" style={ringStyle} ref={(el) => { ringRefs.current[`m${m.id}`] = el; }}>
                  <span className="tts-ring-dot" />
                </span>
              </button>
              <button
                type="button"
                className={`tts-pill ${m.pillSide === 'right' ? 'side-right' : 'side-left'}`}
                style={pillStyle}
                aria-pressed={active}
                ref={(el) => { pillRefs.current[`m${m.id}`] = el; }}
                onClick={() => onSelect(`motor_${m.id}` as TestTarget)}
              >
                {m.label}
              </button>
            </div>
          );
        })}

        <div className={`tts-node ${seederSelected ? 'is-active' : ''} ${seederActive ? 'is-spinning' : ''}`}>
          <button
            type="button"
            className="tts-hit"
            style={{ left: `${SEEDER.ringLeft}%`, top: `${SEEDER.ringTop}%` }}
            aria-label="Pilih Seeder (CH9)"
            aria-pressed={seederSelected}
            onClick={() => onSelect('seeder')}
          >
            <span className="tts-ring" ref={(el) => { ringRefs.current['seeder'] = el; }}>
              <span className="tts-ring-dot" />
            </span>
          </button>
          <button
            type="button"
            className="tts-pill side-right"
            style={{ right: `${SEEDER.pillRight}%`, top: `${SEEDER.pillTop}%` }}
            aria-pressed={seederSelected}
            ref={(el) => { pillRefs.current['seeder'] = el; }}
            onClick={() => onSelect('seeder')}
          >
            SEEDER (CH9)
          </button>
          {seederActive ? (
            <span className="tts-seed-arrow" style={{ left: `${SEEDER.ringLeft}%`, top: `${SEEDER.ringTop + 6}%` }} aria-hidden="true">
              <svg viewBox="0 0 16 24" width="16" height="24" fill="none">
                <path d="M8 2v14" stroke="#4D7C5B" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M3.5 13.5 8 20l4.5-6.5" fill="#4D7C5B" />
              </svg>
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
