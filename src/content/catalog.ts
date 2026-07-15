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
  inspiredBy: string;
  kidFact: string;
  craneFact: string;
};

export type ChallengeTier = "bronze" | "silver" | "gold";

export type ChallengeGoals = {
  distance: number;
  rings: number;
  thermalChain: number;
  targetTime: number;
};

export type ProgressRecord = {
  bestDistance: number;
  bestTime: number;
  bestRings: number;
  bestThermalChain: number;
  completedTiers: ChallengeTier[];
  badge: "none" | "bronze" | "silver" | "gold";
};

export const CHALLENGE_GOALS: Record<ChallengeTier, ChallengeGoals> = {
  bronze: { distance: 80, rings: 5, thermalChain: 2, targetTime: 45 },
  silver: { distance: 130, rings: 8, thermalChain: 3, targetTime: 55 },
  gold: { distance: 185, rings: 12, thermalChain: 4, targetTime: 70 },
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
      "Fold in half. Open it.",
      "Corners to the middle.",
      "Fold the edges in again.",
      "Fold it in half.",
      "Fold both wings down.",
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
      "Fold in half. Open it.",
      "Fold both edges inward.",
      "Curl it into a ring.",
      "Tuck the ends together.",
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
      "Fold in half. Open it.",
      "Corners to the middle.",
      "Fold the point down.",
      "Fold it in half.",
      "Curl both tips up.",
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
      "Fold in half. Open it.",
      "Corners to the middle.",
      "Fold the point down.",
      "Fold the corners in again.",
      "Fold the little point up.",
      "Fold both wings down.",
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
      "Fold in half. Open it.",
      "Corners to the middle.",
      "Fold the point halfway down.",
      "Fold both sides inward.",
      "Fold wide wings down.",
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
      "Fold in half. Open it.",
      "Fold a narrow point.",
      "Fold it in half.",
      "Fold narrow wings down.",
      "Bend the tips opposite ways.",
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
      "Fold in half. Open it.",
      "Fold a narrow point.",
      "Fold front tips outward.",
      "Fold it in half.",
      "Fold wide wings down.",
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
      "Fold in half. Open it.",
      "Corners to the middle.",
      "Fold the point down.",
      "Fold both sides inward.",
      "Fold long wings down.",
    ],
  },
];

export const REGIONS: RegionCatalogEntry[] = [
  {
    id: "wetland_dawn",
    name: "Wetland Dawn",
    concept: "wetland",
    tagline: "Crane lake, teal water, orange cloud light.",
    inspiredBy: "Kushiro Shitsugen, Japan",
    kidFact: "Japan's biggest wetland gives cranes room to dance.",
    craneFact: "Red-crowned cranes bow and leap together when they dance.",
  },
  {
    id: "patchwork_valley",
    name: "Patchwork Valley",
    concept: "patchwork",
    tagline: "Quilted fields, red roofs, soft green thermals.",
    inspiredBy: "Biei, Hokkaido",
    kidFact: "Different crops turn these hills into a giant quilt.",
    craneFact: "Cranes fly with their long necks stretched straight ahead.",
  },
  {
    id: "canyon_dusk",
    name: "Canyon Dusk",
    concept: "canyon",
    tagline: "Layered mesas under ember dusk.",
    inspiredBy: "Zhangye Danxia, China",
    kidFact: "Minerals painted these rock layers over millions of years.",
    craneFact: "Some cranes migrate thousands of miles every year.",
  },
  {
    id: "blossom_overlook",
    name: "Blossom Overlook",
    concept: "blossom",
    tagline: "Petals, high ridges, pale spring sky.",
    inspiredBy: "Mount Yoshino, Japan",
    kidFact: "More than thirty thousand cherry trees bloom on this mountain.",
    craneFact: "A crane's wide wings help it ride rising warm air.",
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

export function badgeForTiers(completedTiers: ChallengeTier[]): ProgressRecord["badge"] {
  if (completedTiers.includes("gold")) {
    return "gold";
  }
  if (completedTiers.includes("silver")) {
    return "silver";
  }
  if (completedTiers.includes("bronze")) {
    return "bronze";
  }
  return "none";
}
