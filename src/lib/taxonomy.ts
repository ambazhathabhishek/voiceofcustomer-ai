export const SENTIMENTS = ["Positive", "Neutral", "Negative"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

export const FEEDBACK_TYPES = [
  "Praise",
  "Complaint",
  "Bug Report",
  "Feature Request",
  "Other",
] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export const THEMES = [
  "Performance",
  "UI/UX",
  "Pricing",
  "Accuracy/Quality",
  "Features",
  "Reliability",
  "Customer Support",
  "Integrations",
  "Accessibility",
  "General Product Experience",
  "Other",
] as const;
export type Theme = (typeof THEMES)[number];

export type Classification = {
  sentiment: Sentiment;
  feedbackType: FeedbackType;
  theme: Theme;
};

export type ReviewRow = {
  id: number;
  text: string;
  rating: number | null;
  date: string | null;
  product: string | null;
};

export type ClassifiedReview = ReviewRow & {
  classification: Classification | null;
  failed?: boolean;
};

export const SENTIMENT_COLOR: Record<Sentiment, string> = {
  Positive: "var(--forest)",
  Neutral: "var(--ochre)",
  Negative: "var(--terracotta)",
};
