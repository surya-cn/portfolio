/**
 * lib/world/travelLogger.ts
 *
 * Dev-only travel instrumentation (?debug=travel).
 * Logs every step of the kiosk-to-portal-to-arrival pipeline with ISO timestamps:
 * 1. Kiosk selection (index, id, source key/click)
 * 2. Portal controller value (targetDistrictId, state, uBoot)
 * 3. Portal door signboard & stored destination (label, targetDistrictId, state)
 * 4. Trigger enter/exit events with local coordinates & player position
 * 5. Travel request dispatch
 * 6. Loading screen progress
 * 7. District mount & unmount
 * 8. Arrival pad check (player facing vs pad facing, away verification)
 */

export interface TravelLogEntry {
  timestamp: string;
  epoch: number;
  phase:
    | "KIOSK_SELECT"
    | "PORTAL_CONTROLLER"
    | "PORTAL_DOOR"
    | "TRIGGER_ENTER"
    | "TRIGGER_EXIT"
    | "TRAVEL_REQUEST"
    | "LOADING_SCREEN"
    | "DISTRICT_MOUNT"
    | "ARRIVAL_PAD";
  data: Record<string, unknown>;
}

class TravelLogger {
  private logs: TravelLogEntry[] = [];
  private isEnabledCache: boolean | null = null;

  public isEnabled(): boolean {
    if (this.isEnabledCache !== null) return this.isEnabledCache;
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    const debug = params.get("debug") || "";
    this.isEnabledCache =
      debug.includes("travel") ||
      params.has("travel") ||
      Boolean(process.env.NEXT_PUBLIC_E2E);
    return this.isEnabledCache;
  }

  private addLog(phase: TravelLogEntry["phase"], data: Record<string, unknown>) {
    const epoch = Date.now();
    const timestamp = new Date(epoch).toISOString();
    const entry: TravelLogEntry = { timestamp, epoch, phase, data };
    this.logs.push(entry);

    if (this.isEnabled()) {
      console.log(
        `%c[TRAVEL_DEBUG] [${timestamp}] [${phase}]`,
        "color: #00f0ff; font-weight: bold;",
        JSON.stringify(data)
      );
    }

    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      const win = window as unknown as { __travelLogs?: TravelLogEntry[] };
      win.__travelLogs = this.logs;
    }
  }

  public logKioskSelect(params: {
    index: number;
    id: string;
    source: "key_digit" | "key_arrows_enter" | "click";
  }) {
    this.addLog("KIOSK_SELECT", params);
  }

  public logPortalController(params: {
    targetDistrictId: string | null;
    portalState: string;
    uBoot: number;
  }) {
    this.addLog("PORTAL_CONTROLLER", params);
  }

  public logPortalDoor(params: {
    districtId: string;
    targetDistrictId: string | null;
    label: string;
    state: string;
  }) {
    this.addLog("PORTAL_DOOR", params);
  }

  public logTrigger(params: {
    event: "ENTER" | "EXIT";
    districtId: string;
    targetDistrictId: string;
    localPos: [number, number, number];
    playerPos: [number, number, number];
  }) {
    this.addLog(params.event === "ENTER" ? "TRIGGER_ENTER" : "TRIGGER_EXIT", params);
  }

  public logTravelRequest(params: { from: string; to: string }) {
    this.addLog("TRAVEL_REQUEST", params);
  }

  public logLoadingScreen(params: { progress: number; target: string }) {
    this.addLog("LOADING_SCREEN", params);
  }

  public logDistrictMount(params: {
    district: string;
    arrivalPoint: [number, number, number];
    arrivalFacing: number;
  }) {
    this.addLog("DISTRICT_MOUNT", params);
  }

  public logArrivalPad(params: {
    playerPos: [number, number, number];
    playerFacing: number;
    padPos: [number, number, number];
    padFacing: number;
    angleDiff: number;
    isFacingAway: boolean;
  }) {
    this.addLog("ARRIVAL_PAD", params);
  }

  public getLogs(): TravelLogEntry[] {
    return [...this.logs];
  }

  public clear() {
    this.logs = [];
    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      const win = window as unknown as { __travelLogs?: TravelLogEntry[] };
      win.__travelLogs = this.logs;
    }
  }
}

export const travelLogger = new TravelLogger();
