import { useState } from "react";

export interface PowercellMeshViewportProps {
  cells: number;
  cellVoltages: (number | null)[];
  isEstimatedCells: boolean;
  lowBattery: boolean;
}

interface CellCalloutSpec {
  index: number;
  label: string;
  anchorX: number;
  anchorY: number;
  elbowX: number;
  elbowY: number;
  endX: number;
  endY: number;
  chipRightPct: number;
  chipTopPct: number;
}

const CALLOUTS_4S: CellCalloutSpec[] = [
  {
    index: 0,
    label: "C1",
    anchorX: 595,
    anchorY: 575,
    elbowX: 430,
    elbowY: 820,
    endX: 350,
    endY: 820,
    chipRightPct: 82.8,
    chipTopPct: 54.7,
  },
  {
    index: 1,
    label: "C2",
    anchorX: 695,
    anchorY: 715,
    elbowX: 535,
    elbowY: 960,
    endX: 455,
    endY: 960,
    chipRightPct: 77.5,
    chipTopPct: 64.0,
  },
  {
    index: 2,
    label: "C3",
    anchorX: 800,
    anchorY: 855,
    elbowX: 645,
    elbowY: 1100,
    endX: 565,
    endY: 1100,
    chipRightPct: 72.0,
    chipTopPct: 73.3,
  },
  {
    index: 3,
    label: "C4",
    anchorX: 905,
    anchorY: 995,
    elbowX: 755,
    elbowY: 1240,
    endX: 675,
    endY: 1240,
    chipRightPct: 66.5,
    chipTopPct: 82.7,
  },
];

const CALLOUTS_6S: CellCalloutSpec[] = [
  {
    index: 0,
    label: "C1",
    anchorX: 565,
    anchorY: 545,
    elbowX: 420,
    elbowY: 745,
    endX: 350,
    endY: 745,
    chipRightPct: 82.8,
    chipTopPct: 49.7,
  },
  {
    index: 1,
    label: "C2",
    anchorX: 635,
    anchorY: 635,
    elbowX: 490,
    elbowY: 845,
    endX: 420,
    endY: 845,
    chipRightPct: 79.3,
    chipTopPct: 56.3,
  },
  {
    index: 2,
    label: "C3",
    anchorX: 705,
    anchorY: 725,
    elbowX: 560,
    elbowY: 945,
    endX: 490,
    endY: 945,
    chipRightPct: 75.8,
    chipTopPct: 63.0,
  },
  {
    index: 3,
    label: "C4",
    anchorX: 775,
    anchorY: 815,
    elbowX: 630,
    elbowY: 1045,
    endX: 560,
    endY: 1045,
    chipRightPct: 72.3,
    chipTopPct: 69.7,
  },
  {
    index: 4,
    label: "C5",
    anchorX: 845,
    anchorY: 905,
    elbowX: 700,
    elbowY: 1145,
    endX: 630,
    endY: 1145,
    chipRightPct: 68.8,
    chipTopPct: 76.3,
  },
  {
    index: 5,
    label: "C6",
    anchorX: 915,
    anchorY: 995,
    elbowX: 770,
    elbowY: 1245,
    endX: 700,
    endY: 1245,
    chipRightPct: 65.3,
    chipTopPct: 83.0,
  },
];

function fmtCellV(v: number | null | undefined, estimated: boolean): string {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) return "-- V";
  return `${estimated ? "~" : ""}${v.toFixed(2)} V`;
}

function isCellOutOfRange(v: number | null | undefined): boolean {
  return typeof v === "number" && Number.isFinite(v) && v > 0 && (v < 3.3 || v > 4.25);
}

/**
 * Modular Powercell Spatial Mesh Viewport.
 * Encapsulates the 2000x1500 blueprint PNG and locked 4:3 SVG leader-line & CAD calibration layer
 * so a future .glb 3D viewer can swap in without changing the parent canvas layout.
 */
export function PowercellMeshViewport({
  cells,
  cellVoltages,
  isEstimatedCells,
  lowBattery,
}: PowercellMeshViewportProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const activeCallouts =
    cells <= 4
      ? CALLOUTS_4S.slice(0, Math.max(1, cells))
      : CALLOUTS_6S.slice(0, Math.min(cells, 6));
  const extraCells = cells > 6 ? cells - 6 : 0;

  return (
    <div className="spm-mesh-stage" aria-label="Visualisasi topologi sel baterai">
      <div className="spm-mesh-frame">
        {/* CAD calibration arcs and fine radial ticks behind/around the battery module */}
        <svg
          className="spm-mesh-orbit"
          viewBox="0 0 2000 1500"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          {/* Outer right-side CAD measurement arc */}
          <path
            d="M 1220 275 A 590 590 0 0 1 1390 1245"
            fill="none"
            stroke="rgba(244, 244, 246, 0.2)"
            strokeWidth="2.2"
          />
          {/* Inner curved orbital guide arc with small direction tick */}
          <path
            d="M 1245 435 A 420 420 0 0 1 1300 1075"
            fill="none"
            stroke="rgba(244, 244, 246, 0.22)"
            strokeWidth="2"
          />
          {/* Subtle calibration ticks on right flank */}
          <line x1="1635" y1="620" x2="1670" y2="610" stroke="rgba(244, 244, 246, 0.24)" strokeWidth="2.2" />
          <line x1="1655" y1="715" x2="1695" y2="715" stroke="rgba(244, 244, 246, 0.26)" strokeWidth="2.2" />
          <line x1="1645" y1="810" x2="1682" y2="818" stroke="rgba(244, 244, 246, 0.24)" strokeWidth="2.2" />
          <line x1="1615" y1="900" x2="1648" y2="914" stroke="rgba(244, 244, 246, 0.2)" strokeWidth="2" />

          {/* Spatial drafting micro-crosshairs (+) */}
          <g stroke="rgba(244, 244, 246, 0.22)" strokeWidth="2.2">
            <line x1="1730" y1="695" x2="1730" y2="735" />
            <line x1="1710" y1="715" x2="1750" y2="715" />

            <line x1="1420" y1="1265" x2="1420" y2="1305" />
            <line x1="1400" y1="1285" x2="1440" y2="1285" />

            <line x1="330" y1="355" x2="330" y2="395" />
            <line x1="310" y1="375" x2="350" y2="375" />
          </g>
        </svg>

        {!imgFailed ? (
          <img
            src="/assets/powercell-4s-mesh.png"
            alt="Astra Versa Powercell Mesh Topology"
            className={`spm-mesh-img${lowBattery ? " is-low" : ""}`}
            draggable={false}
            onError={() => setImgFailed(true)}
          />
        ) : (
          <svg
            className="spm-mesh-img"
            viewBox="0 0 2000 1500"
            fill="none"
            aria-label="Fallback wireframe modul baterai"
          >
            <polygon
              points="420,460 1120,250 1560,520 1560,1040 860,1260 420,980"
              stroke="rgba(244,244,246,0.3)"
              strokeWidth="4"
              fill="rgba(20,20,23,0.4)"
            />
            <text
              x="1000"
              y="760"
              textAnchor="middle"
              fill="rgba(161,161,170,0.65)"
              fontSize="36"
              fontFamily="JetBrains Mono, monospace"
            >
              POWERCELL MESH RIG ({cells}S)
            </text>
          </svg>
        )}

        {/* Locked 2000x1500 SVG leader lines */}
        <svg
          className="spm-mesh-leaders"
          viewBox="0 0 2000 1500"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          {/* Dashed elbow leader line from top of pack toward TEGANGAN TOTAL */}
          <polyline
            points="935,485 1175,185 1410,185"
            fill="none"
            stroke="rgba(244, 244, 246, 0.42)"
            strokeWidth="2.4"
            strokeDasharray="7 7"
          />
          <circle
            cx="935"
            cy="485"
            r="5.5"
            fill="#F4F4F6"
            stroke="#050505"
            strokeWidth="2.5"
          />
          <circle
            cx="1410"
            cy="185"
            r="3.5"
            fill="rgba(244, 244, 246, 0.55)"
          />

          {/* Stair-stepped cell leader lines */}
          {activeCallouts.map((c) => {
            const val = cellVoltages[c.index];
            const isAnomaly = isCellOutOfRange(val);
            const strokeColor = isAnomaly ? "rgba(230, 25, 25, 0.78)" : "rgba(244, 244, 246, 0.45)";
            const dotFill = isAnomaly ? "#E61919" : "#F4F4F6";
            return (
              <g key={c.label}>
                <polyline
                  points={`${c.anchorX},${c.anchorY} ${c.elbowX},${c.elbowY} ${c.endX},${c.endY}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.2"
                />
                <circle
                  cx={c.anchorX}
                  cy={c.anchorY}
                  r="5.5"
                  fill={dotFill}
                  stroke="#050505"
                  strokeWidth="2.5"
                />
              </g>
            );
          })}
        </svg>

        {/* Stair-stepped HTML callout chips locked to the 4:3 wrapper */}
        {activeCallouts.map((c) => {
          const val = cellVoltages[c.index];
          const hasVal = typeof val === "number" && Number.isFinite(val) && val > 0;
          const isAnomaly = isCellOutOfRange(val);
          return (
            <div
              key={c.label}
              className={`spm-cell-callout gcs-mono-num${isAnomaly ? " is-danger" : ""}${cells > 4 ? " is-dense" : ""}`}
              style={{
                right: `${c.chipRightPct}%`,
                top: `${c.chipTopPct}%`,
              }}
            >
              <span className="spm-cell-callout-id">{c.label}:</span>
              <span className={`spm-cell-callout-val${!hasVal ? " is-muted" : ""}`}>
                {fmtCellV(val, isEstimatedCells)}
              </span>
            </div>
          );
        })}

        {extraCells > 0 ? (
          <div
            className="spm-cell-callout spm-cell-callout-extra gcs-mono-num is-dense"
            style={{ right: "54%", top: "91%" }}
          >
            <span className="spm-cell-callout-id">+{extraCells}S:</span>
            <span className="spm-cell-callout-val is-muted">
              {fmtCellV(cellVoltages[6], isEstimatedCells)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
