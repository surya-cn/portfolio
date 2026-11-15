import { PetContent, PetMeadowContent } from "../types";

export const DEFAULT_PETS: PetContent[] = [
  {
    id: "buddy-dog",
    name: "Buddy",
    kind: "dog",
    breed: "Golden Retriever",
    colors: {
      primary: "#d97706",   // Warm golden honey coat
      secondary: "#fef3c7", // Cream snout and chest
      collar: "#dc2626",    // Classic crimson collar
    },
    personality: "Eager, loyal companion who bounds over with a joyful wag.",
  },
  {
    id: "buster-dog",
    name: "Buster",
    kind: "dog",
    breed: "Tri-Color Beagle",
    colors: {
      primary: "#78350f",   // Rich earthen brown saddle
      secondary: "#f8fafc", // Crisp white muzzle and paws
      collar: "#2563eb",    // Cobalt blue collar
    },
    personality: "Curious sniffer always investigating meadow clover tufts.",
  },
  {
    id: "luna-cat",
    name: "Luna",
    kind: "cat",
    breed: "Tuxedo Cat",
    colors: {
      primary: "#1e293b",   // Midnight charcoal coat
      secondary: "#f1f5f9", // Pristine white bib and boots
      collar: "#0d9488",    // Emerald teal bell collar
    },
    personality: "Graceful and poised, purring softly from an attentive distance.",
  },
  {
    id: "mochi-cat",
    name: "Mochi",
    kind: "cat",
    breed: "Ginger Tabby",
    colors: {
      primary: "#ea580c",   // Vibrant ginger orange fur
      secondary: "#ffedd5", // Warm peach belly and tail tip
      collar: "#9333ea",    // Royal violet bell collar
    },
    personality: "Sun-loving feline content to knead and observe floating kites.",
  },
];

export const PET_MEADOW_CONTENT: PetMeadowContent = {
  meadowName: "Green Valley Sunlit Meadow",
  petPromptPrefix: "Pet",
  pettedToastSuffix: "leans into your hand with delight! ✨",
  pets: DEFAULT_PETS,
};

/**
 * Procedural fixture generator for pet cardinalities (0, 1, 4, 30)
 */
export function getPetsFixture(count: number): PetContent[] {
  if (count <= 0) return [];
  if (count <= DEFAULT_PETS.length) return DEFAULT_PETS.slice(0, count);

  const fixture: PetContent[] = [];
  for (let i = 0; i < count; i++) {
    const base = DEFAULT_PETS[i % DEFAULT_PETS.length];
    fixture.push({
      ...base,
      id: `${base.id}-${Math.floor(i / DEFAULT_PETS.length) + 1}`,
      name: `${base.name} #${i + 1}`,
    });
  }
  return fixture;
}
