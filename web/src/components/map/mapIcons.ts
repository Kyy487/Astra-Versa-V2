import L from "leaflet";

export function createQuadMarkerIcon(heading: number | null, tactical = false) {
  const rot = heading !== null && Number.isFinite(heading) ? heading : 0;
  const size = tactical ? 84 : 40;
  const anchor = size / 2;

  if (tactical) {
    return L.divIcon({
      className: "ov-map-drone-icon",
      iconSize: [size, size],
      iconAnchor: [anchor, anchor],
      html: `
        <div class="mc-drone-marker-wrap">
          <span class="mc-drone-radar-outer"></span>
          <span class="mc-drone-radar-inner"></span>
          <svg class="mc-drone-vector" width="84" height="84" viewBox="0 0 84 84" fill="none" style="transform: rotate(${rot}deg);" aria-hidden="true">
            <line x1="42" y1="42" x2="42" y2="8" stroke="#E61919" stroke-width="1.8" stroke-linecap="round" />
            <polygon points="42,4 46,12 38,12" fill="#E61919" />
          </svg>
          <svg class="mc-drone-quad" width="28" height="28" viewBox="0 0 24 24" fill="none" style="transform: rotate(${rot}deg);" aria-hidden="true">
            <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" stroke="#F4F4F6" stroke-width="2" stroke-linecap="round"/>
            <line x1="18.5" y1="5.5" x2="5.5" y2="18.5" stroke="#F4F4F6" stroke-width="2" stroke-linecap="round"/>
            <circle cx="5.5" cy="5.5" r="2.3" fill="#050505" stroke="#F4F4F6" stroke-width="1.5"/>
            <circle cx="18.5" cy="5.5" r="2.3" fill="#050505" stroke="#F4F4F6" stroke-width="1.5"/>
            <circle cx="5.5" cy="18.5" r="2.3" fill="#050505" stroke="#F4F4F6" stroke-width="1.5"/>
            <circle cx="18.5" cy="18.5" r="2.3" fill="#050505" stroke="#F4F4F6" stroke-width="1.5"/>
            <polygon points="12,7 15,12 12,16 9,12" fill="#F4F4F6"/>
            <circle cx="12" cy="11.5" r="1.4" fill="#E61919"/>
          </svg>
        </div>
      `,
    });
  }

  return L.divIcon({
    className: "ov-map-drone-icon",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `
      <div class="ov-map-drone-wrap">
        <span class="ov-map-radar-ring"></span>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style="transform: rotate(${rot}deg);" aria-hidden="true">
          <line x1="6" y1="6" x2="18" y2="18" stroke="#F4F4F6" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="18" y1="6" x2="6" y2="18" stroke="#F4F4F6" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="6" cy="6" r="2.2" fill="#050505" stroke="#F4F4F6" stroke-width="1.4"/>
          <circle cx="18" cy="6" r="2.2" fill="#050505" stroke="#F4F4F6" stroke-width="1.4"/>
          <circle cx="6" cy="18" r="2.2" fill="#050505" stroke="#F4F4F6" stroke-width="1.4"/>
          <circle cx="18" cy="18" r="2.2" fill="#050505" stroke="#F4F4F6" stroke-width="1.4"/>
          <polygon points="12,7.5 14.5,12 12,15.5 9.5,12" fill="#F4F4F6"/>
          <circle cx="12" cy="11.5" r="1.3" fill="#E61919"/>
        </svg>
      </div>
    `,
  });
}

export function createWaypointPinIcon(label: string, kind: "waypoint" | "drop" | "site" = "waypoint") {
  if (kind === "site") {
    return L.divIcon({
      className: "ov-map-wp-icon",
      iconSize: [44, 28],
      iconAnchor: [22, 24],
      html: `
        <div class="ov-map-wp">
          <span class="ov-map-wp-label">${label}</span>
          <span class="ov-map-wp-pin"></span>
        </div>
      `,
    });
  }

  return L.divIcon({
    className: "ov-map-wp-icon",
    iconSize: [36, 40],
    iconAnchor: [18, 36],
    html: `
      <div class="mc-wp-pin-wrap">
        <svg width="26" height="32" viewBox="0 0 26 32" fill="none" aria-hidden="true">
          <path d="M13 1C6.9 1 2 5.9 2 12c0 7.7 11 18.6 11 18.6S24 19.7 24 12C24 5.9 19.1 1 13 1Z" fill="#E61919" stroke="#F4F4F6" stroke-width="1.3"/>
          <text x="13" y="15" text-anchor="middle" font-size="7.5" font-weight="700" fill="#FFFFFF" font-family="JetBrains Mono, monospace">${label}</text>
        </svg>
        <span class="mc-wp-pin-dot"></span>
      </div>
    `,
  });
}
