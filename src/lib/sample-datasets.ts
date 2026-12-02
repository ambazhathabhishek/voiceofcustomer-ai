import type { ProductInsight } from "./insights.functions";
import type { ClassifiedReview, Classification, FeedbackType, Sentiment, Theme } from "./taxonomy";

type ReviewSeed = {
  text: string;
  rating: number;
  sentiment: Sentiment;
  feedbackType: FeedbackType;
  theme: Theme;
};

export type SampleDataset = {
  id: string;
  title: string;
  industry: string;
  description: string;
  reviewCount: number;
  products: string[];
  reviews: ClassifiedReview[];
  insights: ProductInsight[];
};

const ENDINGS: Record<Sentiment, string[]> = {
  Positive: [
    "I would happily use the service again.",
    "That made the overall experience feel dependable.",
    "It is a detail I appreciated as a customer.",
    "I would recommend this part of the experience.",
    "It made the process feel straightforward.",
  ],
  Neutral: [
    "It worked, although there is room to make the experience clearer.",
    "I would like to see how consistently this works over time.",
    "The experience was acceptable but not particularly memorable.",
    "A small improvement here would make the process easier.",
    "I would consider using it again after a few improvements.",
  ],
  Negative: [
    "I hope the team investigates this rather than treating it as a one-off.",
    "It made the experience more difficult than it needed to be.",
    "I would be more confident using the service if this were resolved.",
    "This is the main reason I hesitated to use the service again.",
    "I had to spend extra time sorting it out.",
  ],
};

const ECOMMERCE: ReviewSeed[] = [
  { text: "Checkout was quick and the delivery estimate stayed accurate from order to arrival.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Performance" },
  { text: "The item arrived well packed and matched the size guide and product photographs.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Accuracy/Quality" },
  { text: "The return label was ready immediately and the refund appeared on my card within three days.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Customer Support" },
  { text: "Order tracking updated at each handoff and gave me a useful delivery window.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Reliability" },
  { text: "The product filters made it easy to compare sizes, colours and materials before buying.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "UI/UX" },
  { text: "The loyalty discount applied correctly and the final amount matched the basket.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Pricing" },
  { text: "Tracking stopped updating after dispatch and the parcel arrived four days later than promised.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Performance" },
  { text: "The colour looked different from the photographs and the material felt cheaper than described.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Accuracy/Quality" },
  { text: "The return portal repeatedly rejected a valid order number and support sent the same instructions.", rating: 1, sentiment: "Negative", feedbackType: "Bug Report", theme: "UI/UX" },
  { text: "The refund was marked complete in my account but never appeared on my original payment method.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Reliability" },
  { text: "The outer packaging was damaged and one item was missing from the sealed parcel.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Accuracy/Quality" },
  { text: "A delivery fee appeared only at the final checkout step, after I had entered my details.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Pricing" },
  { text: "I would like a clearer comparison of materials and care instructions on product pages.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "It would help to save multiple delivery addresses and choose one at checkout.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "The website is generally straightforward, but the stock status was not clear for a few sizes.", rating: 3, sentiment: "Neutral", feedbackType: "Other", theme: "General Product Experience" },
];

const HOSPITALITY: ReviewSeed[] = [
  { text: "Reception welcomed us quickly and had the room ready before the published check-in time.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Customer Support" },
  { text: "The room was spotless, quiet and exactly as described in the booking photographs.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Accuracy/Quality" },
  { text: "Breakfast service was organised and staff clearly explained the allergy-friendly options.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Customer Support" },
  { text: "The mobile key worked throughout the stay and saved a trip back to reception.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Reliability" },
  { text: "The location details and public transport directions made arrival much easier.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "General Product Experience" },
  { text: "Housekeeping responded promptly when we asked for extra towels and fresh water.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Performance" },
  { text: "Our room was not ready at the confirmed check-in time and nobody could give an estimate.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Performance" },
  { text: "The bathroom had not been cleaned properly and the issue was still there after housekeeping visited.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Accuracy/Quality" },
  { text: "The booking page showed breakfast as included but the front desk charged us again.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Pricing" },
  { text: "The room key stopped working twice and the replacement process took too long.", rating: 2, sentiment: "Negative", feedbackType: "Bug Report", theme: "Reliability" },
  { text: "Noise from the corridor continued late at night and the request to investigate was not followed up.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Customer Support" },
  { text: "The lift was out of service and there was no clear accessibility alternative offered.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Accessibility" },
  { text: "A clearer online option to request a quieter room before arrival would be useful.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "It would be helpful to see restaurant opening hours and current menus in the guest portal.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "The stay was fine overall, although the information about late checkout was not consistent.", rating: 3, sentiment: "Neutral", feedbackType: "Other", theme: "General Product Experience" },
];

const BANKING: ReviewSeed[] = [
  { text: "The balance and recent transactions updated immediately after my card payment.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Performance" },
  { text: "The app login was straightforward and the biometric sign-in worked reliably.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Reliability" },
  { text: "The spending categories made it easier to understand where my monthly money went.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Features" },
  { text: "A scheduled transfer arrived on time and the confirmation was easy to find.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Reliability" },
  { text: "Support explained the card replacement process clearly and kept me updated.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Customer Support" },
  { text: "The fee breakdown before confirming an international transfer was clear and useful.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Pricing" },
  { text: "The app showed a completed transfer but the recipient had not received the funds the next day.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Reliability" },
  { text: "The transaction list takes a long time to load and sometimes shows an old balance until I refresh.", rating: 2, sentiment: "Negative", feedbackType: "Bug Report", theme: "Performance" },
  { text: "I could not find a clear explanation for a foreign exchange fee that appeared after the transaction.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Pricing" },
  { text: "The identity verification screen kept restarting when I tried to submit the final document.", rating: 1, sentiment: "Negative", feedbackType: "Bug Report", theme: "UI/UX" },
  { text: "I reported a card payment I did not recognise and waited several days without an update.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Customer Support" },
  { text: "The app logged me out during a payment and did not explain whether the payment had gone through.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Reliability" },
  { text: "Please add downloadable monthly statements in a format that works with common accounting tools.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Integrations" },
  { text: "A clearer way to set and edit recurring payment limits would be useful.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "The app covers the basics, but I needed to contact support to understand some account settings.", rating: 3, sentiment: "Neutral", feedbackType: "Other", theme: "General Product Experience" },
];

const FOOD: ReviewSeed[] = [
  { text: "The order arrived within the promised window and the food was still hot.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Performance" },
  { text: "Everything in the bag matched the receipt, including the sauces and drinks.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Accuracy/Quality" },
  { text: "The courier instructions were clear and the handoff was quick at the building entrance.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "UI/UX" },
  { text: "The restaurant menu showed accurate availability and I was not asked to replace sold-out items.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Reliability" },
  { text: "The order history made it easy to repeat a previous meal without rebuilding the basket.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Features" },
  { text: "Support refunded the missing side dish quickly and the explanation was clear.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Customer Support" },
  { text: "The courier arrived almost an hour late and the delivery tracker stopped moving.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Performance" },
  { text: "Two drinks were missing and the receipt still showed the full order as delivered.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Accuracy/Quality" },
  { text: "The app accepted my order and charged me, then cancelled it without a useful explanation.", rating: 1, sentiment: "Negative", feedbackType: "Bug Report", theme: "Reliability" },
  { text: "The service fee increased at checkout and the reason for the change was not explained.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Pricing" },
  { text: "The delivery address marker moved to the next street and the courier could not find the entrance.", rating: 2, sentiment: "Negative", feedbackType: "Bug Report", theme: "UI/UX" },
  { text: "The food arrived cold and the restaurant said it had been waiting for collection for a long time.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Accuracy/Quality" },
  { text: "Please let customers schedule an order for a specific time later in the day.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "A single place to report missing items and attach a photo would make issue resolution easier.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "The selection is good, although delivery availability changes between the menu and checkout.", rating: 3, sentiment: "Neutral", feedbackType: "Other", theme: "General Product Experience" },
];

const SAAS: ReviewSeed[] = [
  { text: "The workspace loads quickly and switching between projects feels noticeably smoother.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Performance" },
  { text: "The interface is clear enough that new teammates found the main tasks without training.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "UI/UX" },
  { text: "The activity history made it easy to understand who changed a shared project and when.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Features" },
  { text: "The connection with our calendar stayed in sync after we updated meeting times.", rating: 5, sentiment: "Positive", feedbackType: "Praise", theme: "Integrations" },
  { text: "Support reproduced the issue quickly and followed up with a clear workaround.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Customer Support" },
  { text: "The plan comparison explained storage and seat limits clearly before renewal.", rating: 4, sentiment: "Positive", feedbackType: "Praise", theme: "Pricing" },
  { text: "The editor froze while saving a long document and I had to recreate several changes.", rating: 1, sentiment: "Negative", feedbackType: "Bug Report", theme: "Reliability" },
  { text: "Search returns incomplete results unless I refresh the page and repeat the query.", rating: 2, sentiment: "Negative", feedbackType: "Bug Report", theme: "Performance" },
  { text: "The export file omitted some custom fields that were visible in the report preview.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "Accuracy/Quality" },
  { text: "It is difficult to manage permissions because role settings are spread across several screens.", rating: 2, sentiment: "Negative", feedbackType: "Complaint", theme: "UI/UX" },
  { text: "The monthly price changed at renewal and the notice did not explain which plan feature caused it.", rating: 1, sentiment: "Negative", feedbackType: "Complaint", theme: "Pricing" },
  { text: "The integration disconnected twice and did not show an alert when synchronisation stopped.", rating: 2, sentiment: "Negative", feedbackType: "Bug Report", theme: "Integrations" },
  { text: "Please add a simpler way to create reusable report templates for different teams.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Features" },
  { text: "A keyboard shortcut list inside the application would make frequent actions easier to learn.", rating: 3, sentiment: "Neutral", feedbackType: "Feature Request", theme: "Accessibility" },
  { text: "The product is useful for our team, but onboarding could explain the permission model more clearly.", rating: 3, sentiment: "Neutral", feedbackType: "Other", theme: "General Product Experience" },
];

const MONTHS = ["2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03"];

function makeReviews(seeds: ReviewSeed[], products: string[], idOffset: number): ClassifiedReview[] {
  return seeds.flatMap((seed, seedIndex) =>
    ENDINGS[seed.sentiment].map((ending, variant) => {
      const month = MONTHS[(seedIndex * 2 + variant) % MONTHS.length]!;
      const day = String(((seedIndex * 7 + variant * 5) % 27) + 1).padStart(2, "0");
      const classification: Classification = {
        sentiment: seed.sentiment,
        feedbackType: seed.feedbackType,
        theme: seed.theme,
      };
      return {
        id: idOffset + seedIndex * 5 + variant,
        text: seed.text + " " + ending,
        rating: seed.rating,
        date: month + "-" + day,
        product: products[(seedIndex + variant) % products.length]!,
        classification,
      };
    }),
  );
}

function makeInsights(entries: [string, string, string, string, Sentiment?, FeedbackType?, Theme?][]): ProductInsight[] {
  return entries.map(([title, observation, whyItMatters, suggestedAction, sentiment, type, theme]) => ({
    title,
    observation,
    whyItMatters,
    suggestedAction,
    evidence: sentiment || type || theme ? {
      ...(sentiment ? { sentiment } : {}),
      ...(type ? { type } : {}),
      ...(theme ? { theme } : {}),
    } : null,
  }));
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: "ecommerce",
    title: "E-commerce customer experience",
    industry: "Retail",
    description: "Delivery, returns, checkout, product quality and online shopping feedback.",
    reviewCount: 75,
    products: ["Online Store", "Mobile App", "Returns Portal", "Delivery Service"],
    reviews: makeReviews(ECOMMERCE, ["Online Store", "Mobile App", "Returns Portal", "Delivery Service"], 1000),
    insights: makeInsights([
      ["Delivery reliability shapes trust", "Customers praise accurate tracking when the delivery estimate stays dependable, while late arrivals and stalled tracking are recurring frustrations.", "Delivery communication is part of the customer experience, not just a logistics detail.", "Review carrier handoffs and make late-delivery status updates more proactive.", "Negative", "Complaint", "Performance"],
      ["Returns need a consistent end-to-end journey", "Feedback highlights both fast refunds and friction in the return portal or refund status.", "A broken return step can undermine confidence even when the original purchase was smooth.", "Test order lookup, return-label creation and refund confirmation as one journey.", "Negative", "Bug Report", "UI/UX"],
      ["Product information supports purchase confidence", "Customers value accurate size, colour and material details and ask for clearer comparisons.", "Better product information can reduce uncertainty before checkout.", "Review product-page photography, size guidance and care information.", "Positive", "Praise", "Accuracy/Quality"],
    ]),
  },
  {
    id: "hospitality",
    title: "Hotel & hospitality feedback",
    industry: "Hospitality",
    description: "Guest experience across check-in, rooms, housekeeping, amenities and service.",
    reviewCount: 75,
    products: ["City Hotel", "Coastal Retreat", "Guest Portal", "Dining Service"],
    reviews: makeReviews(HOSPITALITY, ["City Hotel", "Coastal Retreat", "Guest Portal", "Dining Service"], 2000),
    insights: makeInsights([
      ["Arrival and check-in set the tone", "Guests value a ready room and clear reception communication, while delays without an estimate cause frustration.", "The first interaction strongly influences how guests interpret the rest of the stay.", "Track room-readiness updates and give reception a clear escalation path.", "Negative", "Complaint", "Performance"],
      ["Room condition is a basic trust signal", "Guests comment on cleanliness and whether the delivered room matches the booking description.", "Guests expect the delivered room to match what was booked.", "Add a consistent room-readiness check before releasing rooms.", "Negative", "Complaint", "Accuracy/Quality"],
      ["Digital convenience should include accessibility", "Guests appreciate mobile keys but flag gaps when lift access or alternatives are unavailable.", "Convenience features should not make essential services harder to access.", "Review accessible routes and make alternatives visible in the guest information.", "Negative", "Complaint", "Accessibility"],
    ]),
  },
  {
    id: "banking",
    title: "Banking customer experience",
    industry: "Financial Services",
    description: "Mobile banking, transfers, account access, fees and customer support feedback.",
    reviewCount: 75,
    products: ["Mobile Banking", "Current Account", "Transfers", "Card Services"],
    reviews: makeReviews(BANKING, ["Mobile Banking", "Current Account", "Transfers", "Card Services"], 3000),
    insights: makeInsights([
      ["Transaction confidence depends on reliable status", "Customers value immediate transaction updates but report uncertainty when a transfer or card payment status is unclear.", "Ambiguous payment states can create avoidable anxiety and support demand.", "Make pending, completed and failed transaction states explicit and consistent.", "Negative", "Complaint", "Reliability"],
      ["Support follow-through matters for sensitive issues", "Positive feedback mentions clear explanations, while unresolved payment concerns create strong dissatisfaction.", "Customers need timely ownership when an issue affects access to their money.", "Review response ownership and status updates for disputed transactions.", "Negative", "Complaint", "Customer Support"],
      ["Self-service controls can improve everyday use", "Customers appreciate spending categories and request clearer recurring-payment controls and statements.", "Small self-service improvements can reduce the need to contact support.", "Prioritise account controls and statement export based on customer demand.", "Neutral", "Feature Request", "Features"],
    ]),
  },
  {
    id: "food-delivery",
    title: "Food delivery experience",
    industry: "Food Services",
    description: "Ordering, delivery times, order accuracy, courier handoff and food quality.",
    reviewCount: 75,
    products: ["QuickPlate App", "Restaurant Orders", "Courier Delivery", "Customer Support"],
    reviews: makeReviews(FOOD, ["QuickPlate App", "Restaurant Orders", "Courier Delivery", "Customer Support"], 4000),
    insights: makeInsights([
      ["Delivery timing is central to satisfaction", "Customers praise orders that arrive within the stated window and complain when tracking stalls or delivery is substantially late.", "The delivery estimate shapes expectations before the food arrives.", "Review delivery-time accuracy and the quality of delay notifications.", "Negative", "Complaint", "Performance"],
      ["Order accuracy affects perceived value", "Customers mention missing items and incorrect order status alongside positive feedback about complete orders.", "Customers judge the full order against what they paid for.", "Check restaurant packing confirmation and the delivered-item resolution flow.", "Negative", "Complaint", "Accuracy/Quality"],
      ["Issue resolution should be easy to evidence", "Customers value prompt refunds and ask for a simpler way to report missing items with supporting photos.", "Clear evidence makes support decisions easier for both customers and the service team.", "Consider a guided missing-item form with optional photo attachment.", "Neutral", "Feature Request", "Features"],
    ]),
  },
  {
    id: "saas",
    title: "SaaS product feedback",
    industry: "Software",
    description: "Product usability, reliability, integrations, pricing and support feedback.",
    reviewCount: 75,
    products: ["Task Workspace", "Analytics Studio", "Team Admin", "Integrations Hub"],
    reviews: makeReviews(SAAS, ["Task Workspace", "Analytics Studio", "Team Admin", "Integrations Hub"], 5000),
    insights: makeInsights([
      ["Reliability during editing is essential", "Customers appreciate smooth workspaces but report lost changes when the editor freezes during save.", "A save failure can affect confidence in the whole product, not just one feature.", "Review editor autosave behaviour and recovery for interrupted sessions.", "Negative", "Bug Report", "Reliability"],
      ["Integrations need visible health signals", "Customers value successful calendar connections but become frustrated when synchronisation stops without an alert.", "Silent integration failures can make downstream information unreliable.", "Show connection status and the last successful synchronisation time.", "Negative", "Bug Report", "Integrations"],
      ["Permission clarity is a usability opportunity", "Feedback describes role settings as difficult to find and asks for reusable report templates and shortcuts.", "Discoverability affects how quickly teams can adopt more advanced workflows.", "Review role-setting navigation and provide contextual guidance.", "Negative", "Complaint", "UI/UX"],
    ]),
  },
];

export type SampleDatasetSummary = Pick<SampleDataset, "id" | "title" | "industry" | "description" | "reviewCount">;

export const SAMPLE_DATASET_SUMMARIES: SampleDatasetSummary[] = SAMPLE_DATASETS.map(
  ({ id, title, industry, description, reviewCount }) => ({ id, title, industry, description, reviewCount }),
);

export function getSampleDataset(id: string): SampleDataset | undefined {
  return SAMPLE_DATASETS.find((dataset) => dataset.id === id);
}

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  return /[",\r\n]/.test(text) ? "\"" + text.replace(/"/g, "\"\"") + "\"" : text;
}

export function downloadSampleCsv(id: string): void {
  const dataset = getSampleDataset(id);
  if (!dataset || typeof document === "undefined") return;
  const rows = [
    ["Review_Text", "Star_Rating", "Review_Date", "Product"],
    ...dataset.reviews.map((review) => [review.text, review.rating, review.date, review.product]),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = dataset.id + "-customer-reviews-sample.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
