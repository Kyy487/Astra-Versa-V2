import type { BatteryStatus } from "./battery";
import type { SeedStatus } from "./seed";

export interface MotorStatus {
  id: number;
  pwm: number;
  percent: number;
}

export interface PowerInfo {
  source?: string | null;
  battery_id?: number | null;
  remaining_percent?: number | null;
  energy_consumed_wh?: number | null;
  energy_capacity_wh?: number | null;
  cell_voltages_v?: number[] | null;
  temperature_c?: number | null;
  load_percent?: number | null;
  usb_connected?: boolean | null;
  power_brick_out?: boolean | null;
}

export interface NavInfo {
  alt_amsl_m?: number | null;
  alt_rel_m?: number | null;
  airspeed_mps?: number | null;
  groundspeed_mps?: number | null;
  climb_mps?: number | null;
  throttle_percent?: number | null;
  heading_deg?: number | null;
  cog_deg?: number | null;
  vx_mps?: number | null;
  vy_mps?: number | null;
  vz_mps?: number | null;
  wind_speed_mps?: number | null;
  wind_direction_deg?: number | null;
  wind_source?: string | null;
  alt_agl_m?: number | null;
  alt_agl_source?: string | null;
}

export interface MissionInfo {
  current_wp?: number | null;
  total_wp?: number | null;
  next_wp_lat?: number | null;
  next_wp_lon?: number | null;
  wp_distance_m?: number | null;
  target_bearing_deg?: number | null;
  nav_bearing_deg?: number | null;
  nav_roll_deg?: number | null;
  nav_pitch_deg?: number | null;
  xtrack_error_m?: number | null;
  state?: string | null;
}

export interface ServoChannel {
  channel: number;
  pwm: number;
  percent?: number | null;
  function?: string | null;
}

export interface ServoInfo {
  channels?: ServoChannel[];
  last_drop?: {
    time: string;
    channel: number;
    pwm: number;
    ack_result: string;
    drop_id?: string | null;
  } | null;
}

export interface HealthInfo {
  prearm_ok?: boolean | null;
  ekf_ok?: boolean | null;
  ekf_flags?: number | null;
  vibration_x?: number | null;
  vibration_y?: number | null;
  vibration_z?: number | null;
  clipping_events?: number | null;
  comm_drop_rate?: number | null;
  comm_errors?: number | null;
  failsafe?: string[];
}

export interface LinkInfo {
  rssi?: number | null;
  remrssi?: number | null;
  noise?: number | null;
  remnoise?: number | null;
  rx_errors?: number | null;
  fixed?: number | null;
  txbuf_percent?: number | null;
}

export interface DroneStatus {
  connected: boolean;
  mode: string | null;
  armed: boolean;
  lat: number | null;
  lon: number | null;
  alt: number | null;
  pitch: number | null;
  roll: number | null;
  yaw: number | null;
  speed: number | null;
  voltage: number | null;
  current: number | null;
  gps_fix: number | null;
  satellites: number | null;
  motors: MotorStatus[] | null;
  battery: BatteryStatus;
  seed: SeedStatus;
  avg_speed: number | null;
  power?: PowerInfo;
  nav?: NavInfo;
  mission?: MissionInfo;
  servo?: ServoInfo;
  health?: HealthInfo;
  link?: LinkInfo;
}

export interface TelemetrySample {
  time: number;
  lat: number | null;
  lon: number | null;
  alt: number | null;
  speed: number | null;
  yaw: number | null;
  voltage: number | null;
  current: number | null;
  battery: number | null;
  satellites: number | null;
  gps_fix: number | null;
  mode: string | null;
  armed: boolean;
  motors: MotorStatus[] | null;
  seed_remaining: number | null;
}
