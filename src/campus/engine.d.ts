export type CampusQuality = 'high' | 'low';
export type InteriorRef = { id: string; name: string };
export type SunInfo = { date: Date; live: boolean; azimuth: number; elevation: number };
export type ImageryStatus = { status: 'loading' | 'ready' | 'error'; provider: 'google' | 'esri'; attribution?: string; message?: string; tiles?: number };
export type NavInfo = { to: string; id: string; total: number; remaining: number; eta: number; turn: { dir: 'left' | 'right'; sharp: boolean; in: number } | null; auto: boolean; arrived: boolean; walking: boolean; elapsed: number };
export type PhotoInfo = { phase: 'building' | 'tracing' | 'done' | 'off' | 'error'; samples?: number; max?: number; value?: number; triangles?: number; message?: string };
export type CampusApi = {
  photoMode(on: boolean | number): Promise<boolean>;
  setPeople(on: boolean): void;
  life(): { status?: string; students: number; people: boolean; buses?: number; cars?: number; suvs?: number; twoWheelers?: number; bicycles?: number; streetlights?: number; reconstruction: boolean };
  realism(): { quality: CampusQuality; softShadows: boolean; skyEnvironment: boolean; water: number; particles: boolean; godRays: boolean; grade: boolean; photo: number | null };
  navigate(to: string, from?: string): { name: string; length: number } | null;
  navWalk(on: boolean): void;
  clearNav(): void;
  destinations(): { id: string; name: string }[];
  names: Record<string, string>;
  interiorNames: Record<string, string>;
  views: string[];
  setView(name: string): void;
  focusBuilding(code: string): void;
  select(code: string | null): void;
  setEvening(on: boolean): void;
  startTour(): void;
  stopTour(): void;
  enterInterior(id: string): void;
  exitInterior(): void;
  walkKey(k: 'f' | 'b' | 'l' | 'r' | 'run', on: boolean): void;
  getMode(): string;
  /** street level ("pegman"): default drops at the centre of the current map view */
  streetView(x?: number, z?: number, yaw?: number): void;
  exitStreet(): void;
  /** turn the view so north is up */
  resetNorth(): void;
  /** true = 3D (tilted), false = straight down (2D) */
  setTilt(tilted: boolean): void;
  /** compass heading of the view in degrees (0 = north) */
  heading(): number;
  /** zoom by a distance factor (<1 = in) */
  zoom(factor: number): void;
  /** sun for a moment at the campus (Date or ISO string); null = follow the real clock */
  setSunTime(date: Date | string | null): void;
  getSun(): SunInfo;
  setLabels(on: boolean): void;
  setLabelInsets(insets: { top?: number }): void;
  setCamera(px: number, py: number, pz: number, tx: number, ty: number, tz: number): void;
  stats(): Record<string, unknown>;
  pickAt(x: number, y: number): string | null;
  project(code: string): { x: number; y: number; visible: boolean };
  dispose(): void;
};
export function createCampus(container: HTMLElement, opts?: {
  quality?: CampusQuality;
  /** fixed moment for the sun (default: live, real time at the campus) */
  sunTime?: Date | string;
  /** browser key with the Map Tiles API enabled: shows Google satellite imagery as the ground (needs billing) */
  googleKey?: string;
  /** ArcGIS Location Platform API key (free account): shows Esri World Imagery as the ground */
  esriKey?: string;
  contextUrl?: string;
  onSelect?: (code: string | null, info: { name: string; interiors: InteriorRef[] } | null) => void;
  onTour?: (info: { index: number; total: number; title: string; sub: string | null } | null) => void;
  onMode?: (mode: string) => void;
  onInterior?: (info: InteriorRef | null) => void;
  onProgress?: (p: number, msg: string) => void;
  onSun?: (info: SunInfo) => void;
  onHeading?: (deg: number) => void;
  onImagery?: (s: ImageryStatus) => void;
  onNav?: (n: NavInfo | null) => void;
  onPhoto?: (p: PhotoInfo) => void;
}): Promise<CampusApi>;
