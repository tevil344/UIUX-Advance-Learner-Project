// ============================================================
// MindEase Design Tokens & Constants
// ============================================================

// --- COLOUR PALETTE ---
export const COLORS = {
  light: {
    bgPrimary: "#FAFAF8",
    bgSecondary: "#F0EEE8",
    textPrimary: "#1A1A18",
    textSecondary: "#6B6960",
  },
  dark: {
    bgPrimary: "#1A1A18",
    bgSecondary: "#252521",
    textPrimary: "#F0EEE8",
    textSecondary: "#9C9A92",
  },
  accent: {
    purple: "#7F77DD",
    teal: "#1D9E75",
    amber: "#BA7517",
    amberDeep: "#854F0B",
  },
} as const;

// --- TYPOGRAPHY ---
export const TYPOGRAPHY = {
  headingLg: { fontSize: 22, fontWeight: "500" as const, lineHeight: 28 },
  headingMd: { fontSize: 18, fontWeight: "500" as const, lineHeight: 24 },
  headingSm: { fontSize: 16, fontWeight: "500" as const, lineHeight: 22 },
  body: { fontSize: 16, fontWeight: "400" as const, lineHeight: 27.2 },
  caption: { fontSize: 13, fontWeight: "400" as const, lineHeight: 18 },
} as const;

// --- SPACING ---
export const SPACING = {
  base: 8,
  componentPad: 16,
  screenX: 20,
} as const;

// --- BORDER RADII ---
export const RADII = {
  card: 12,
  button: 8,
  pill: 20,
} as const;

// --- ALIAS GENERATION ---
export const ALIAS_ADJECTIVES = [
  "Calm", "Gentle", "Brave", "Bright", "Wise",
  "Quiet", "Kind", "Warm", "Swift", "Soft",
  "Bold", "Clear", "True", "Deep", "Free",
  "Glad", "Pure", "Safe", "Still", "Strong",
  "Steady", "Serene", "Tender", "Vivid", "Mindful",
  "Patient", "Radiant", "Resilient", "Hopeful", "Curious",
] as const;

export const ALIAS_NOUNS = [
  "River", "Cloud", "Leaf", "Star", "Moon",
  "Pebble", "Breeze", "Spark", "Wave", "Bloom",
  "Fern", "Coral", "Ember", "Dawn", "Dusk",
  "Pine", "Lotus", "Rain", "Willow", "Meadow",
  "Harbor", "Canyon", "Prism", "Shore", "Summit",
  "Feather", "Lantern", "Ripple", "Horizon", "Glacier",
] as const;

export function generateAlias(): string {
  const adj = ALIAS_ADJECTIVES[Math.floor(Math.random() * ALIAS_ADJECTIVES.length)];
  const noun = ALIAS_NOUNS[Math.floor(Math.random() * ALIAS_NOUNS.length)];
  const num = Math.floor(Math.random() * 900) + 100; // 100–999
  return `${adj}${noun}${num}`;
}

export function generateAliasSet(count: number = 3): string[] {
  const set = new Set<string>();
  while (set.size < count) {
    set.add(generateAlias());
  }
  return Array.from(set);
}

// --- EMOTIONAL LEXICON ---
export const EMOTIONAL_CLUSTERS = {
  overwhelm: [
    "stuck", "exhausted", "drowning", "too much", "can't cope",
    "buried", "overwhelmed", "suffocating", "trapped",
  ],
  isolation: [
    "alone", "nobody", "invisible", "disconnected", "left out",
    "abandoned", "ignored", "lonely",
  ],
  self_criticism: [
    "failure", "useless", "stupid", "worthless", "pathetic",
    "weak", "disappointing", "incompetent",
  ],
  fear: [
    "scared", "anxious", "worried", "panicking", "dread",
    "terrified", "nervous", "afraid",
  ],
  grief: [
    "lost", "empty", "numb", "hollow", "gone",
    "miss", "grief", "mourning", "heartbroken",
  ],
  positive_anchor: [
    "grateful", "proud", "calm", "hopeful", "better",
    "managed", "good", "okay", "strong", "improving",
  ],
} as const;

export type EmotionalCluster = keyof typeof EMOTIONAL_CLUSTERS;

// Flat lookup: word → cluster
export const WORD_TO_CLUSTER: Record<string, EmotionalCluster> = {};
for (const [cluster, words] of Object.entries(EMOTIONAL_CLUSTERS)) {
  for (const word of words) {
    WORD_TO_CLUSTER[word] = cluster as EmotionalCluster;
  }
}

// --- MOOD EMOJIS ---
export const MOOD_EMOJIS = [
  { score: 1, emoji: "😞", label: "very_low" },
  { score: 2, emoji: "😔", label: "low" },
  { score: 3, emoji: "😟", label: "somewhat_low" },
  { score: 4, emoji: "😐", label: "below_average" },
  { score: 5, emoji: "🙂", label: "neutral" },
  { score: 6, emoji: "😊", label: "slightly_good" },
  { score: 7, emoji: "😄", label: "good" },
  { score: 8, emoji: "😁", label: "very_good" },
  { score: 9, emoji: "🤩", label: "great" },
  { score: 10, emoji: "🥳", label: "excellent" },
] as const;

// --- CBT EXERCISE TYPES ---
export const CBT_EXERCISES = [
  "thought_record",
  "cognitive_reframing",
  "behavioural_activation",
  "breathing_478",
] as const;

export type CbtExerciseType = (typeof CBT_EXERCISES)[number];

// --- CRISIS HELPLINES (India) ---
export const HELPLINES = [
  { name: "iCall", number: "9152987821", available: "Mon–Sat, 8am–10pm" },
  { name: "Vandrevala Foundation", number: "1860-2662-345", available: "24/7" },
] as const;
