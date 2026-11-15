import { PondActivityContent } from "../types";

// =========================================================================
// GREEN VALLEY POND ACTIVITIES CONTENT (Single Source of Truth)
// Defines all species, prompts, and activity labels.
// =========================================================================
export const POND_ACTIVITIES_CONTENT: PondActivityContent = {
  fishing: {
    spotName: "Zen Pond Shore Pier",
    equipPrompt: "Press [E] to Take Fishing Rod",
    unequipPrompt: "Press [Q] or [ESC] to Return Rod",
    castPrompt: "Press [E] to Cast Line",
    hookPrompt: "BITE! Press [E] to Hook!",
    reelPrompt: "Hold [E] to Reel In!",
    biteMessage: "Something is tugging at the line...",
    missedMessage: "The fish got away! Cast again.",
    catchToastPrefix: "Caught",
    species: [
      {
        id: "emerald-koi",
        name: "Emerald Koi",
        minSizeCm: 28,
        maxSizeCm: 54,
        rarity: "uncommon",
        description: "Vibrant emerald green scales mirroring the valley vegetation.",
      },
      {
        id: "zen-mirror-carp",
        name: "Zen Mirror Carp",
        minSizeCm: 34,
        maxSizeCm: 70,
        rarity: "common",
        description: "A peaceful freshwater swimmer dwelling in deep clear pools.",
      },
      {
        id: "golden-tench",
        name: "Golden Tench",
        minSizeCm: 22,
        maxSizeCm: 44,
        rarity: "common",
        description: "Lithe and golden, fond of sandy weed beds along the pond shallows.",
      },
      {
        id: "cyber-bluegill",
        name: "Cyber Bluegill",
        minSizeCm: 15,
        maxSizeCm: 27,
        rarity: "rare",
        description: "Bioluminescent dorsal fins that faintly pulse in moonlight.",
      },
      {
        id: "valley-stream-trout",
        name: "Green Valley Trout",
        minSizeCm: 26,
        maxSizeCm: 56,
        rarity: "common",
        description: "Classic native stream swimmer with iridescent spotted flanks.",
      },
      {
        id: "moonlight-tetra",
        name: "Moonlight Tetra",
        minSizeCm: 12,
        maxSizeCm: 21,
        rarity: "rare",
        description: "Translucent aquatic wonder that glints like polished glass.",
      },
    ],
  },
  stoneSkipping: {
    spotName: "Smooth River Stone Pile",
    pickPrompt: "Press [E] to Pick Up Flat Stone",
    chargePrompt: "Hold [E] to Charge Throw",
    throwPrompt: "Release [E] to Skip Stone",
    cancelPrompt: "Press [ESC] to Drop Stone",
    skipCountLabel: "Skips",
    bestLabel: "Best",
    sinkMessage: "Stone sank into the depths.",
    plopMessage: "Plop! Straight down without a skip.",
  },
};
