export type CampusQuality = 'high' | 'low';
export type InteriorRef = { id: string; name: string };
export type CampusApi = {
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
  pickAt(x: number, y: number): string | null;
  project(code: string): { x: number; y: number; visible: boolean };
  dispose(): void;
};
export function createCampus(container: HTMLElement, opts?: {
  quality?: CampusQuality; hdrUrl?: string;
  onSelect?: (code: string | null, info: { name: string; interiors: InteriorRef[] } | null) => void;
  onTour?: (info: { index: number; total: number; title: string; sub: string | null } | null) => void;
  onMode?: (mode: string) => void;
  onInterior?: (info: InteriorRef | null) => void;
  onProgress?: (p: number, msg: string) => void;
}): Promise<CampusApi>;
