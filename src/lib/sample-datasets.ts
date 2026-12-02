import Papa from "papaparse";

import type { ProductInsight } from "./insights.functions";
import { reviews as banking } from "./sample-reviews/banking";
import { reviews as ecommerce } from "./sample-reviews/ecommerce";
import { reviews as foodDelivery } from "./sample-reviews/food-delivery";
import { reviews as hospitality } from "./sample-reviews/hospitality";
import { reviews as saas } from "./sample-reviews/saas";
import type { ClassifiedReview, FeedbackType, Sentiment, Theme } from "./taxonomy";

export type SampleReview = [
  text: string,
  rating: number,
  date: string,
  product: string,
  sentiment: Sentiment,
  feedbackType: FeedbackType,
  theme: Theme,
];

export type SampleDataset = {
  id: string;
  title: string;
  industry: string;
  description: string;
  reviews: ClassifiedReview[];
  insights: [ProductInsight, ProductInsight, ProductInsight];
};

function toClassifiedReviews(reviews: SampleReview[]): ClassifiedReview[] {
  return reviews.map(([text, rating, date, product, sentiment, feedbackType, theme], id) => ({
    id,
    text,
    rating,
    date,
    product,
    classification: { sentiment, feedbackType, theme },
  }));
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: "ecommerce",
    title: "E-commerce customer experience",
    industry: "Retail",
    description: "Shopping, checkout, parcel delivery, returns, and product quality at Vellumfern.",
    reviews: toClassifiedReviews(ecommerce),
    insights: [
      {
        title: "Missed delivery promises cost customers time",
        observation:
          "Five performance complaints describe late deliveries or stock that appeared ready to ship. Customers mention missing a birthday and staying home for a van that never came.",
        whyItMatters:
          "Customers plan purchases and their day around the delivery window shown at checkout.",
        suggestedAction:
          "Test a delay message with the revised delivery window before the original slot expires.",
        evidence: { type: "Complaint", theme: "Performance" },
      },
      {
        title: "Return errors block the next step",
        observation:
          "Reliability bug reports include return forms that reset or freeze and a label that points to the wrong order.",
        whyItMatters: "Customers can lose time or send a return with the wrong tracking number.",
        suggestedAction:
          "Test labels and locker collection end to end on mobile, including a second return from the same account.",
        evidence: { type: "Bug Report", theme: "Reliability" },
      },
      {
        title: "Accurate product details earn praise",
        observation:
          "Eleven reviews praise product accuracy or quality, including garment fit, finish, and dimensions that match the listing.",
        whyItMatters:
          "Customers describe using these details to decide whether a product will fit their space or needs.",
        suggestedAction:
          "Use the praised listings to set a standard for garment measurements, materials, and product photos.",
        evidence: { type: "Praise", theme: "Accuracy/Quality" },
      },
    ],
  },
  {
    id: "hospitality",
    title: "Hotel and hospitality feedback",
    industry: "Hospitality",
    description: "Guest service, rooms, accessibility, and dining at Merrowglass properties.",
    reviews: toClassifiedReviews(hospitality),
    insights: [
      {
        title: "Bathroom cleanliness varies between stays",
        observation:
          "Seven quality complaints include used items left in bathrooms, damp linens, or a meal that did not match what the guest ordered.",
        whyItMatters:
          "Visible misses in room preparation or food orders can quickly erode a guest's confidence in the rest of the stay.",
        suggestedAction:
          "Pilot a final bathroom check before handing over keys and review meal-change tickets separately.",
        evidence: { type: "Complaint", theme: "Accuracy/Quality" },
      },
      {
        title: "Step-free access can break along the route",
        observation:
          "Five accessibility complaints include a locked ramp, a heavy door, and a lift detour with steps. The other two concern difficult-to-read or hard-to-hear guest information.",
        whyItMatters:
          "The advertised route is useful only if guests can complete it independently.",
        suggestedAction:
          "Walk the step-free routes at different hours and validate the alternative routes with guests who use them.",
        evidence: { type: "Complaint", theme: "Accessibility" },
      },
      {
        title: "Staff follow-through earns positive feedback",
        observation:
          "Ten reviews praise support. Examples include checking allergy information, arranging a late meal, and returning a forgotten sketchbook.",
        whyItMatters: "Guests value staff who can resolve a concrete problem during their stay.",
        suggestedAction:
          "Record the handoffs behind these examples and use them in front-desk and dining orientation.",
        evidence: { type: "Praise", theme: "Customer Support" },
      },
    ],
  },
  {
    id: "banking",
    title: "Banking customer experience",
    industry: "Financial services",
    description: "Transfer status, account fees, card controls, and disputes at Alderquay.",
    reviews: toClassifiedReviews(banking),
    insights: [
      {
        title: "Transfer status needs a clear next step",
        observation:
          "Reliability complaints describe transfers stuck at pending, marked complete before funds arrive, or missing from activity while the balance changes.",
        whyItMatters:
          "Without a dependable status or reference, customers cannot tell whether to wait, retry, or contact support.",
        suggestedAction:
          "Audit transfer status against settlement events and show when to expect the next update in each state.",
        evidence: { type: "Complaint", theme: "Reliability" },
      },
      {
        title: "Dispute handoffs repeat work",
        observation:
          "Seven support complaints include repeated receipt requests, conflicting deadlines, and cases closed without an update.",
        whyItMatters:
          "Customers already concerned about their money must reconstruct what happened for each new contact.",
        suggestedAction:
          "Give each dispute a visible owner and checklist of evidence received, with the next update date.",
        evidence: { type: "Complaint", theme: "Customer Support" },
      },
      {
        title: "Recurring payments and cards need finer controls",
        observation:
          "Ten feature requests include skipping one scheduled transfer, naming digital cards, and setting temporary card limits.",
        whyItMatters:
          "Customers want to handle one-off changes without rebuilding recurring payments or disabling a whole card.",
        suggestedAction:
          "Prototype a skip-once control for scheduled payments and test it against editing or cancelling in customer interviews.",
        evidence: { type: "Feature Request", theme: "Features" },
      },
    ],
  },
  {
    id: "food-delivery",
    title: "Food delivery experience",
    industry: "Food services",
    description: "Meal accuracy, delivery estimates, courier handoffs, and support at Pepperwake.",
    reviews: toClassifiedReviews(foodDelivery),
    insights: [
      {
        title: "Order accuracy leads the complaints",
        observation:
          "Twelve quality complaints include missing sides, incorrect substitutions, meals packed in the wrong bag, and spilled items.",
        whyItMatters:
          "A successful handoff does not help when a customer cannot eat the meal they ordered.",
        suggestedAction:
          "Pilot a packing check for item count and dietary changes with kitchens handling frequent substitutions.",
        evidence: { type: "Complaint", theme: "Accuracy/Quality" },
      },
      {
        title: "Late updates make delays harder to manage",
        observation:
          "Eight performance complaints concern delivery timing, including a scheduled dinner that arrived 80 minutes late and estimates that jumped just before collection.",
        whyItMatters:
          "A late or stale estimate gives customers little chance to change meal plans.",
        suggestedAction:
          "Test a revised estimate when pickup or a scheduled delivery slips, and track how far ahead the notice arrives.",
        evidence: { type: "Complaint", theme: "Performance" },
      },
      {
        title: "Customers want item-level help",
        observation:
          "Several feature requests ask to report multiple missing items together, attach existing photos, or see which items were refunded.",
        whyItMatters:
          "An order-level status can leave customers unsure whether every missing item was handled.",
        suggestedAction:
          "Prototype a single report with item selection, an optional photo, and refund status for each selected item.",
        evidence: { type: "Feature Request", theme: "Features" },
      },
    ],
  },
  {
    id: "saas",
    title: "SaaS product feedback",
    industry: "Technology",
    description: "Editing, reports, team permissions, and integrations in Quillrelay.",
    reviews: toClassifiedReviews(saas),
    insights: [
      {
        title: "Interrupted editing can lose saved work",
        observation:
          "Reliability bug reports describe vanished drafts after sleep, network drops, concurrent edits, or a second-tab autosave.",
        whyItMatters:
          "When a save indicator overstates what was persisted, customers have no reason to keep a backup.",
        suggestedAction:
          "Reproduce sleep, reconnect, and concurrent editing. Validate the save indicator and recovery history in each case.",
        evidence: { type: "Bug Report", theme: "Reliability" },
      },
      {
        title: "Connector failures can look healthy",
        observation:
          "Eight integration bug reports include calendar events that stopped importing and a renamed channel that stopped receiving updates while settings still looked healthy.",
        whyItMatters:
          "Teams may rely on downstream schedules or notifications before realizing they are stale.",
        suggestedAction:
          "Show the last successful run and a meaningful warning after repeated failures or a renamed destination.",
        evidence: { type: "Bug Report", theme: "Integrations" },
      },
      {
        title: "Teams ask to reuse common setups",
        observation:
          "The 14 general feature requests include report templates, saved permission presets, and reusable configuration for invitations and approvals.",
        whyItMatters:
          "Repeated setup invites mistakes in work teams need to perform each week or for each new group.",
        suggestedAction:
          "Test one team-owned report template and one permission preset before designing a broader template system.",
        evidence: { type: "Feature Request", theme: "Features" },
      },
    ],
  },
];

export function sampleCsv(sample: SampleDataset): string {
  return Papa.unparse({
    fields: ["Review_Text", "Star_Rating", "Review_Date", "Product"],
    data: sample.reviews.map(({ text, rating, date, product }) => [text, rating, date, product]),
  });
}

export function downloadSampleCsv(sample: SampleDataset) {
  const csv = new Blob([sampleCsv(sample)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(csv);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${sample.id}-customer-reviews-sample.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to consume the URL after the click.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
