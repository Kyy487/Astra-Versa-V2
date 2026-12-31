import { Fragment } from "react";
import type { TestTarget } from "../../types";

export interface SequentialTimelineBarProps {
  selected: TestTarget;
  testing: boolean;
  completedTargets: Set<string>;
  onSelect: (target: TestTarget) => void;
}

const TIMELINE_NODES: { target: TestTarget; label: string }[] = [
  { target: "motor_1", label: "M1 (CCW)" },
  { target: "motor_2", label: "M2 (CCW)" },
  { target: "motor_3", label: "M3 (CW)" },
  { target: "motor_4", label: "M4 (CW)" },
  { target: "seeder", label: "SEEDER (CH9)" },
];

export function SequentialTimelineBar({
  selected,
  testing,
  completedTargets,
  onSelect,
}: SequentialTimelineBarProps) {
  const isNodeSelected = (nodeTarget: TestTarget) => {
    if (selected === "all_motors") return nodeTarget !== "seeder";
    return selected === nodeTarget;
  };

  return (
    <section className="thr-panel thr-timeline-bar" aria-label="Sequential test timeline">
      <div className="thr-timeline-head">
        <h2>SEQUENTIAL TEST TIMELINE</h2>
        <span className={`thr-pill gcs-mono-num ${testing ? "is-warn" : "is-muted"}`}>
          {testing ? "TESTING" : "STANDBY / IDLE"}
        </span>
      </div>

      <div className="thr-timeline-nodes">
        {TIMELINE_NODES.map((node, idx) => {
          const active = isNodeSelected(node.target);
          const hot = active && testing;
          const done = completedTargets.has(node.target);
          return (
            <Fragment key={node.target}>
              <button
                type="button"
                className={`thr-tl-node gcs-mono-num${hot ? " is-testing" : active ? " is-active" : ""}${done ? " is-done" : ""}`}
                onClick={() => onSelect(node.target)}
                title={`Pilih target ${node.label}`}
              >
                {done ? (
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2.2 6.2 4.8 8.8 9.8 3.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
                <span>{node.label}</span>
              </button>
              {idx < TIMELINE_NODES.length - 1 ? (
                <span className="thr-tl-arrow" aria-hidden="true">
                  <svg width="18" height="10" viewBox="0 0 18 10" fill="none">
                    <line x1="0" y1="5" x2="14" y2="5" stroke="currentColor" strokeWidth="1" />
                    <path d="M12 2.5 15.5 5 12 7.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              ) : null}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}
