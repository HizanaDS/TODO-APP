export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: "high" | "medium" | "low";
  category: string;
  createdAt: string;
  dueDate?: string;
}

export type ThemeId = "mono-charcoal" | "warm-clay" | "cosmic-indigo" | "sage-forest" | "cyber-amber";

export interface ColorTheme {
  id: ThemeId;
  name: string;
  bgClass: string;          // Page background
  containerClass: string;   // Main widget container background
  cardClass: string;        // Inner items / cards
  textClass: string;        // Core text
  mutedTextClass: string;   // Secondary text
  accentClass: string;      // Accent highlights / button bg
  accentTextClass: string;  // Text on accent button
  borderColorClass: string; // Dynamic border colors for borders/separators
  accentBorderClass: string;// Highlights border accent overlay
  glowColorClass: string;   // Shadow glow colors
}

export interface AIInsight {
  focusTaskId: string;
  reasoning: string;
  reminder: string;
  actionableTip: string;
  suggestedBreakTime: string;
  suggestedTasks?: {
    title: string;
    priority: "high" | "medium" | "low";
    category?: string;
  }[];
}
