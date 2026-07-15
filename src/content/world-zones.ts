import canyon from "../../content/world/zones/canyon_dusk.json";
import patchwork from "../../content/world/zones/patchwork_valley.json";
import wetland from "../../content/world/zones/wetland_dawn.json";

export type ZoneConcept = "wetland" | "patchwork" | "canyon";

export type ZoneNeighbor = {
  zoneId: string;
  direction: [number, number, number];
  distanceMeters: number;
  transitionStartMeters: number;
  corridor: "open_water" | "countryside";
  availableInV1: boolean;
};

export type ZoneLandmark = {
  id: string;
  name: string;
  position: [number, number, number];
  paintedSilhouetteAsset: string;
  kind: "reed_island" | "mountain_peak" | "farmhouse" | "field_rows" | "river_path" | "mesa";
  kidFact: string;
};

export type WorldZone = {
  id: string;
  name: string;
  concept: ZoneConcept;
  mapCoordinates: { latitude: number; longitude: number };
  worldPosition: [number, number, number];
  inspiredBy: string;
  kidFact: string;
  craneFact: string;
  panorama: {
    sky: string;
    farMountains: string;
    mist: string;
    clouds: string;
    shore: string;
  };
  neighbors: ZoneNeighbor[];
  landmarks: ZoneLandmark[];
};

export const WORLD_ZONES = [wetland, patchwork, canyon] as WorldZone[];

export function getWorldZone(zoneId: string) {
  return WORLD_ZONES.find((zone) => zone.id === zoneId) ?? WORLD_ZONES[0];
}

export function getForwardStream(zoneId: string) {
  const current = getWorldZone(zoneId);
  const ahead = current.neighbors
    .filter((neighbor) => neighbor.direction[2] < 0)
    .map((neighbor) => getWorldZone(neighbor.zoneId));
  return [current, ...ahead];
}

export function toWorldCoordinates(zoneId: string, local: [number, number, number]) {
  const origin = getWorldZone(zoneId).worldPosition;
  return [origin[0] + local[0], origin[1] + local[1], origin[2] + local[2]] as [number, number, number];
}
