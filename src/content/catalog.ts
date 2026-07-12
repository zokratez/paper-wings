export type PlaneDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type PlaneCatalogEntry = {
  id: string;
  name: string;
  difficulty: PlaneDifficulty;
  personality: string;
  tuning: {
    baseSpeed: number;
    glideEfficiency: number;
    stability: number;
    windSensitivity: number;
    thermalMultiplier: number;
  };
  folds: string[];
};

export type RegionCatalogEntry = {
  id: string;
  name: string;
  concept: "wetland" | "patchwork" | "canyon" | "blossom";
  tagline: string;
};

export type ProgressRecord = {
  bestDistance: number;
  bestTime: number;
  badge: "none" | "bronze" | "silver" | "gold";
};

export const PLANES: PlaneCatalogEntry[] = [
  {
    id: "classic_dart",
    name: "Classic Dart",
    difficulty: "Beginner",
    personality: "Fast and straight, the universal starter.",
    tuning: {
      baseSpeed: 7.2,
      glideEfficiency: 0.88,
      stability: 0.72,
      windSensitivity: 0.65,
      thermalMultiplier: 1.4,
    },
    folds: [
      "Fold the paper in half lengthwise, then open it flat.",
      "Fold both top corners into the center crease.",
      "Fold the new slanted edges into the center again.",
      "Fold the plane closed along the center crease.",
      "Fold each wing down so the long edges line up.",
    ],
  },
  {
    id: "ring",
    name: "The Ring",
    difficulty: "Beginner",
    personality: "Weird and wonderful, the science one.",
    tuning: {
      baseSpeed: 5.6,
      glideEfficiency: 0.96,
      stability: 0.8,
      windSensitivity: 0.78,
      thermalMultiplier: 1.55,
    },
    folds: [
      "Fold the paper in half lengthwise, then open it flat.",
      "Fold the top and bottom edges inward to make a sturdy band.",
      "Curve the band into a ring and tuck one end into the other.",
      "Pull one side forward into a tapered nose.",
    ],
  },
  {
    id: "loop_plane",
    name: "Loop Plane",
    difficulty: "Beginner",
    personality: "Loves stunts and loops.",
    tuning: {
      baseSpeed: 6.2,
      glideEfficiency: 0.82,
      stability: 0.58,
      windSensitivity: 0.74,
      thermalMultiplier: 1.35,
    },
    folds: [
      "Make a center crease and open the paper.",
      "Fold the top corners toward the middle.",
      "Fold the nose down to make a soft triangle.",
      "Fold the plane closed.",
      "Curl the back wing tips gently upward.",
    ],
  },
  {
    id: "nakamura_lock",
    name: "Nakamura Lock",
    difficulty: "Intermediate",
    personality: "Long, graceful flights with a locked nose.",
    tuning: {
      baseSpeed: 6.8,
      glideEfficiency: 1.05,
      stability: 0.86,
      windSensitivity: 0.7,
      thermalMultiplier: 1.62,
    },
    folds: [
      "Fold the paper in half, then open it.",
      "Fold top corners into the center line.",
      "Fold the nose down, leaving a small point below.",
      "Fold the corners in again over the nose.",
      "Lock the small point up over the folds.",
      "Close it and fold broad gliding wings.",
    ],
  },
  {
    id: "stealth_glider",
    name: "Stealth Glider",
    difficulty: "Intermediate",
    personality: "Stays aloft forever.",
    tuning: {
      baseSpeed: 5.9,
      glideEfficiency: 1.15,
      stability: 0.9,
      windSensitivity: 0.62,
      thermalMultiplier: 1.72,
    },
    folds: [
      "Fold a center crease and open.",
      "Fold the top corners to the center.",
      "Fold the top point down halfway.",
      "Fold both shoulders inward.",
      "Close the body and make wide wings.",
    ],
  },
  {
    id: "light_spinner",
    name: "Light Spinner",
    difficulty: "Intermediate",
    personality: "Corkscrew fun.",
    tuning: {
      baseSpeed: 6.4,
      glideEfficiency: 0.78,
      stability: 0.48,
      windSensitivity: 0.92,
      thermalMultiplier: 1.32,
    },
    folds: [
      "Make a center crease and open.",
      "Fold a slim dart nose.",
      "Close the plane.",
      "Fold narrow wings.",
      "Lift one wing tip and lower the other for spin.",
    ],
  },
  {
    id: "canard",
    name: "Canard",
    difficulty: "Advanced",
    personality: "The aerodynamics lesson.",
    tuning: {
      baseSpeed: 6.6,
      glideEfficiency: 0.98,
      stability: 0.68,
      windSensitivity: 0.82,
      thermalMultiplier: 1.48,
    },
    folds: [
      "Fold a center crease and open.",
      "Shape a narrow nose.",
      "Fold the front tips outward into canards.",
      "Close the body.",
      "Fold the main wings broad and level.",
    ],
  },
  {
    id: "bird",
    name: "The Bird",
    difficulty: "Advanced",
    personality: "Maximum distance.",
    tuning: {
      baseSpeed: 7.0,
      glideEfficiency: 1.18,
      stability: 0.76,
      windSensitivity: 0.72,
      thermalMultiplier: 1.78,
    },
    folds: [
      "Fold the paper in half and open.",
      "Fold both top corners into the center crease.",
      "Fold the nose down and shape the small center lock.",
      "Fold both shoulders into the center again.",
      "Close the plane and fold the long wings into place.",
    ],
  },
];

export const REGIONS: RegionCatalogEntry[] = [
  {
    id: "wetland_dawn",
    name: "Wetland Dawn",
    concept: "wetland",
    tagline: "Crane lake, teal water, orange cloud light.",
  },
  {
    id: "patchwork_valley",
    name: "Patchwork Valley",
    concept: "patchwork",
    tagline: "Quilted fields, red roofs, soft green thermals.",
  },
  {
    id: "canyon_dusk",
    name: "Canyon Dusk",
    concept: "canyon",
    tagline: "Layered mesas under ember dusk.",
  },
  {
    id: "blossom_overlook",
    name: "Blossom Overlook",
    concept: "blossom",
    tagline: "Petals, high ridges, pale spring sky.",
  },
];

export function badgeFor(distance: number): ProgressRecord["badge"] {
  if (distance >= 180) {
    return "gold";
  }
  if (distance >= 110) {
    return "silver";
  }
  if (distance >= 45) {
    return "bronze";
  }
  return "none";
}
