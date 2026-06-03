export type Stage =
  | "new"
  | "qualified"
  | "demo_booked"
  | "agreement_sent"
  | "signed"
  | "in_development"
  | "active"
  | "lost";

export const STAGES: { key: Stage; label: string; tone: string }[] = [
  { key: "new", label: "New Lead", tone: "stone" },
  { key: "qualified", label: "Qualified", tone: "cool" },
  { key: "demo_booked", label: "Demo Booked", tone: "violet" },
  { key: "agreement_sent", label: "Agreement Sent", tone: "amber" },
  { key: "signed", label: "Signed", tone: "lime" },
  { key: "in_development", label: "In Development", tone: "orange" },
  { key: "active", label: "Active", tone: "emerald" },
  { key: "lost", label: "Lost", tone: "rose" },
];

export const STAGE_LABELS: Record<Stage, string> =
  Object.fromEntries(STAGES.map((s) => [s.key, s.label])) as Record<Stage, string>;

/** Stages shown on the sales kanban — lead through signed. */
export const SALES_STAGES: Stage[] = [
  "new",
  "qualified",
  "demo_booked",
  "agreement_sent",
  "signed",
];

/** Stages considered "post-sale" — live on the Active Accounts page. */
export const POST_SALE_STAGES: Stage[] = ["in_development", "active"];

export type Deal = {
  id: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  stage: Stage;
  value: number;
  build_fee: number;
  mrr: number;
  source: string;
  owner: string;
  owner_id?: string | null;
  created_at: string;
  stage_entered_at: string;
  activation_date: string | null;
  notes: string;
};

export type Activity = {
  id: string;
  deal_id: string;
  type: "note" | "call" | "sms" | "email" | "meeting" | "stage_change" | "voicemail";
  body: string;
  created_at: string;
  author: string;
  direction?: "inbound" | "outbound" | "internal";
  metadata?: Record<string, unknown>;
};

// ============================================================================
// Leads — pre-sales pool, separate from Deals (clients).
// Every inbound SMS/call creates a lead; qualified leads convert to clients.
// ============================================================================
export type LeadStage =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export const LEAD_STAGES: { key: LeadStage; label: string; tone: string }[] = [
  { key: "new",         label: "New",          tone: "stone" },
  { key: "contacted",   label: "Contacted",    tone: "cool" },
  { key: "qualified",   label: "Qualified",    tone: "violet" },
  { key: "proposal",    label: "Proposal",     tone: "amber" },
  { key: "negotiation", label: "Negotiation",  tone: "orange" },
  { key: "won",         label: "Won",          tone: "emerald" },
  { key: "lost",        label: "Lost",         tone: "rose" },
];

export const LEAD_STAGE_LABELS: Record<LeadStage, string> =
  Object.fromEntries(LEAD_STAGES.map((s) => [s.key, s.label])) as Record<LeadStage, string>;

/** Stages shown on the leads kanban — won/lost shown but visually subdued. */
export const ACTIVE_LEAD_STAGES: LeadStage[] = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "negotiation",
];

export const TERMINAL_LEAD_STAGES: LeadStage[] = ["won", "lost"];

export type LeadSource =
  | "inbound_sms"
  | "inbound_call"
  | "website"
  | "referral"
  | "ad"
  | "manual"
  | "other";

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  inbound_sms: "Inbound SMS",
  inbound_call: "Inbound Call",
  website: "Website",
  referral: "Referral",
  ad: "Ad",
  manual: "Manual",
  other: "Other",
};

export type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  stage: LeadStage;
  source: LeadSource;
  source_detail: string;
  owner: string;
  owner_id: string | null;
  objections: string[];
  lost_reason: string;
  ai_summary: string;
  ai_summary_at: string | null;
  created_at: string;
  stage_entered_at: string;
  last_activity_at: string;
  converted_client_id: string | null;
  notes: string;
};

export type Service = {
  id: string;
  name: string;
  description: string;
  price: number;
  billing: "one_time" | "monthly" | "yearly";
  category: string;
};

export type AgreementStatus =
  | "draft"
  | "sent"
  | "signed"
  | "declined"
  | "expired";

export type AgreementLineItem = {
  service_id: string;
  name: string;
  price: number;
  billing: "one_time" | "monthly" | "yearly";
  qty: number;
};

export type Agreement = {
  id: string;
  deal_id: string;
  number: string;
  status: AgreementStatus;
  line_items: AgreementLineItem[];
  build_fee: number;
  monthly_retainer: number;
  created_at: string;
  sent_at: string | null;
  signed_at: string | null;
  declined_at: string | null;
  expires_at: string | null;
};

const SOURCES = ["Inbound", "Outbound", "Referral", "LinkedIn", "Cold Email", "Partner"];
const OWNERS = ["Matthew", "Sarah", "Jake"];

function dateOffset(daysBack: number) {
  return new Date(Date.now() - daysBack * 86400000).toISOString();
}

export const MOCK_DEALS: Deal[] = [
  {
    id: "d-001",
    company: "Apex Plumbing Co.",
    contact_name: "Bill Garner",
    email: "bill@apexplumbing.com",
    phone: "(555) 123-4567",
    address: { street: "812 Sycamore Ave", city: "Indianapolis", state: "IN", zip: "46201" },
    stage: "qualified",
    value: 14400,
    build_fee: 1500,
    mrr: 1200,
    source: "LinkedIn",
    owner: "Matthew",
    created_at: dateOffset(18),
    stage_entered_at: dateOffset(4),
    activation_date: null,
    notes: "Looking for AI receptionist + lead capture. Currently using a generic answering service.",
  },
  {
    id: "d-002",
    company: "Northstar HVAC",
    contact_name: "Maria Chen",
    email: "maria@northstarhvac.com",
    phone: "(555) 234-5678",
    address: { street: "2105 Northstar Pkwy", city: "Columbus", state: "OH", zip: "43215" },
    stage: "demo_booked",
    value: 24000,
    build_fee: 2500,
    mrr: 2000,
    source: "Referral",
    owner: "Matthew",
    created_at: dateOffset(12),
    stage_entered_at: dateOffset(2),
    activation_date: null,
    notes: "Demo set for Friday 2pm. They want full front office automation.",
  },
  {
    id: "d-003",
    company: "Bright Smile Dental",
    contact_name: "Dr. Sam Olusola",
    email: "sam@brightsmile.com",
    phone: "(555) 345-6789",
    address: { street: "44 Park Place", city: "Louisville", state: "KY", zip: "40202" },
    stage: "agreement_sent",
    value: 9600,
    build_fee: 1500,
    mrr: 800,
    source: "Inbound",
    owner: "Sarah",
    created_at: dateOffset(28),
    stage_entered_at: dateOffset(6),
    activation_date: null,
    notes: "Agreement sent 6 days ago. Need to follow up.",
  },
  {
    id: "d-004",
    company: "Greenfield Landscaping",
    contact_name: "Tom Reyes",
    email: "tom@greenfield.com",
    phone: "(555) 456-7890",
    address: { street: "1900 Greenfield Rd", city: "Bloomington", state: "IN", zip: "47403" },
    stage: "agreement_sent",
    value: 18000,
    build_fee: 1800,
    mrr: 1500,
    source: "Cold Email",
    owner: "Matthew",
    created_at: dateOffset(40),
    stage_entered_at: dateOffset(3),
    activation_date: null,
    notes: "Negotiating on contract length. Wants 6 months instead of 12.",
  },
  {
    id: "d-005",
    company: "Lakeside Auto Repair",
    contact_name: "Diane Park",
    email: "diane@lakesideauto.com",
    phone: "(555) 567-8901",
    address: { street: "78 Lakeshore Dr", city: "Cincinnati", state: "OH", zip: "45202" },
    stage: "new",
    value: 7200,
    build_fee: 1200,
    mrr: 600,
    source: "Inbound",
    owner: "Jake",
    created_at: dateOffset(2),
    stage_entered_at: dateOffset(2),
    activation_date: null,
    notes: "Filled out website form yesterday.",
  },
  {
    id: "d-006",
    company: "Stellar Roofing",
    contact_name: "Marcus Webb",
    email: "marcus@stellarroofing.com",
    phone: "(555) 678-9012",
    address: { street: "33 Stellar Way", city: "Indianapolis", state: "IN", zip: "46208" },
    stage: "active",
    value: 36000,
    build_fee: 3000,
    mrr: 3000,
    source: "Partner",
    owner: "Matthew",
    created_at: dateOffset(120),
    stage_entered_at: dateOffset(85),
    activation_date: dateOffset(85),
    notes: "Live since February. Heavy lead volume from Google Ads + AI receptionist.",
  },
  {
    id: "d-007",
    company: "Coastal Cleaners",
    contact_name: "Aisha Patel",
    email: "aisha@coastalcleaners.com",
    phone: "(555) 789-0123",
    address: { street: "612 Coast Ave", city: "Charleston", state: "SC", zip: "29401" },
    stage: "qualified",
    value: 5400,
    build_fee: 1000,
    mrr: 450,
    source: "LinkedIn",
    owner: "Sarah",
    created_at: dateOffset(10),
    stage_entered_at: dateOffset(3),
    activation_date: null,
    notes: "Small operation, 4 trucks. Budget-conscious.",
  },
  {
    id: "d-008",
    company: "Iron Forge Gym",
    contact_name: "Chris Bell",
    email: "chris@ironforge.com",
    phone: "(555) 890-1234",
    address: { street: "991 Forge Lane", city: "Nashville", state: "TN", zip: "37203" },
    stage: "lost",
    value: 0,
    build_fee: 0,
    mrr: 0,
    source: "Cold Email",
    owner: "Jake",
    created_at: dateOffset(50),
    stage_entered_at: dateOffset(12),
    activation_date: null,
    notes: "Went with a cheaper competitor. Marked as lost.",
  },
  {
    id: "d-009",
    company: "Pinnacle Pest Control",
    contact_name: "Lena Ortiz",
    email: "lena@pinnaclepest.com",
    phone: "(555) 901-2345",
    address: { street: "240 Pinnacle Ct", city: "Lexington", state: "KY", zip: "40502" },
    stage: "new",
    value: 10800,
    build_fee: 1500,
    mrr: 900,
    source: "Inbound",
    owner: "Matthew",
    created_at: dateOffset(1),
    stage_entered_at: dateOffset(1),
    activation_date: null,
    notes: "Inbound — referred by Apex Plumbing.",
  },
  {
    id: "d-010",
    company: "Summit Solar",
    contact_name: "Brad Liu",
    email: "brad@summitsolar.com",
    phone: "(555) 012-3456",
    address: { street: "55 Summit Ridge", city: "Asheville", state: "NC", zip: "28801" },
    stage: "agreement_sent",
    value: 30000,
    build_fee: 3500,
    mrr: 2500,
    source: "Referral",
    owner: "Matthew",
    created_at: dateOffset(22),
    stage_entered_at: dateOffset(2),
    activation_date: null,
    notes: "Big deal. Multi-location operator (8 offices).",
  },
  {
    id: "d-011",
    company: "Hometown Electric",
    contact_name: "Janelle Ford",
    email: "janelle@hometownelectric.com",
    phone: "(555) 234-1122",
    address: { street: "1410 Hometown Blvd", city: "Springfield", state: "IL", zip: "62701" },
    stage: "demo_booked",
    value: 12000,
    build_fee: 1500,
    mrr: 1000,
    source: "LinkedIn",
    owner: "Sarah",
    created_at: dateOffset(9),
    stage_entered_at: dateOffset(1),
    activation_date: null,
    notes: "Demo Wednesday morning.",
  },
  {
    id: "d-012",
    company: "Vector Detailing",
    contact_name: "Ricky Bowen",
    email: "ricky@vectordetailing.com",
    phone: "(555) 345-2233",
    address: { street: "207 Vector St", city: "Indianapolis", state: "IN", zip: "46220" },
    stage: "in_development",
    value: 6000,
    build_fee: 1000,
    mrr: 500,
    source: "Outbound",
    owner: "Jake",
    created_at: dateOffset(35),
    stage_entered_at: dateOffset(5),
    activation_date: null,
    notes: "Signed last week. Dev team building the voice agent now.",
  },
  {
    id: "d-013",
    company: "Elite Exteriors",
    contact_name: "Matthew Eichenberger",
    email: "matt@eliteexteriors.com",
    phone: "(555) 555-0001",
    address: { street: "1 Elite Way", city: "Floyd's Knobs", state: "IN", zip: "47119" },
    stage: "active",
    value: 18000,
    build_fee: 2000,
    mrr: 1500,
    source: "Internal",
    owner: "Matthew",
    created_at: dateOffset(180),
    stage_entered_at: dateOffset(120),
    activation_date: dateOffset(120),
    notes: "Our own home services business. Eating our own cooking.",
  },
  {
    id: "d-014",
    company: "Cardinal Roofing",
    contact_name: "Eli Vance",
    email: "eli@cardinalroof.com",
    phone: "(555) 777-3344",
    address: { street: "850 Cardinal Hill", city: "Louisville", state: "KY", zip: "40222" },
    stage: "signed",
    value: 21000,
    build_fee: 2500,
    mrr: 1750,
    source: "Referral",
    owner: "Matthew",
    created_at: dateOffset(20),
    stage_entered_at: dateOffset(2),
    activation_date: null,
    notes: "Deposit paid. Build kicks off Monday.",
  },
];

export const MOCK_ACTIVITIES: Activity[] = [
  {
    id: "a-001",
    deal_id: "d-001",
    type: "call",
    body: "30-min discovery call. Pain: missing 40% of after-hours leads. Wants AI receptionist + SMS follow-up.",
    created_at: dateOffset(4),
    author: "Matthew",
  },
  {
    id: "a-002",
    deal_id: "d-001",
    type: "email",
    body: "Sent intro deck and 2 case studies from similar plumbing clients.",
    created_at: dateOffset(3),
    author: "Matthew",
  },
  {
    id: "a-003",
    deal_id: "d-001",
    type: "stage_change",
    body: "Moved from New Lead → Qualified",
    created_at: dateOffset(4),
    author: "Matthew",
  },
  {
    id: "a-004",
    deal_id: "d-001",
    type: "note",
    body: "Bill mentioned his partner needs to sign off — schedule a call with both.",
    created_at: dateOffset(2),
    author: "Matthew",
  },
  {
    id: "a-005",
    deal_id: "d-002",
    type: "meeting",
    body: "Demo scheduled for Friday 2pm Eastern. Confirmed via calendar invite.",
    created_at: dateOffset(2),
    author: "Matthew",
  },
  {
    id: "a-006",
    deal_id: "d-003",
    type: "email",
    body: "Sent agreement — $9,600/yr ($800/mo + $1,500 build fee). 12-month term.",
    created_at: dateOffset(6),
    author: "Sarah",
  },
];

export const MOCK_SERVICES: Service[] = [
  {
    id: "s-001",
    name: "AI Voice Receptionist",
    description: "24/7 AI phone agent that books appointments and qualifies leads.",
    price: 499,
    billing: "monthly",
    category: "Voice",
  },
  {
    id: "s-002",
    name: "SMS Lead Capture & Follow-up",
    description: "Auto-text inbound leads within 60 seconds. Drip sequence over 14 days.",
    price: 249,
    billing: "monthly",
    category: "Messaging",
  },
  {
    id: "s-003",
    name: "Website Chatbot",
    description: "Embedded AI chat agent on your site. Books appointments directly.",
    price: 199,
    billing: "monthly",
    category: "Web",
  },
  {
    id: "s-004",
    name: "Elite Front Office (Voice + SMS + Web)",
    description: "Our full-stack AI front office — calls, texts, and web chat unified.",
    price: 999,
    billing: "monthly",
    category: "Bundle",
  },
  {
    id: "s-005",
    name: "Build & Onboarding Fee",
    description: "Voice training, knowledge base build, integration setup. White-glove onboarding. One-time.",
    price: 1500,
    billing: "one_time",
    category: "Setup",
  },
  {
    id: "s-006",
    name: "Custom CRM Integration",
    description: "Connect Elite AI agents to your existing CRM (Salesforce, HubSpot, Jobber, etc.).",
    price: 750,
    billing: "one_time",
    category: "Integration",
  },
];

export const MOCK_AGREEMENTS: Agreement[] = [
  {
    id: "ag-001",
    deal_id: "d-006",
    number: "EA-2026-001",
    status: "signed",
    line_items: [
      { service_id: "s-004", name: "Elite Front Office", price: 999, billing: "monthly", qty: 3 },
      { service_id: "s-005", name: "Build & Onboarding Fee", price: 1500, billing: "one_time", qty: 2 },
    ],
    build_fee: 3000,
    monthly_retainer: 2997,
    created_at: dateOffset(120),
    sent_at: dateOffset(118),
    signed_at: dateOffset(115),
    declined_at: null,
    expires_at: null,
  },
  {
    id: "ag-002",
    deal_id: "d-012",
    number: "EA-2026-002",
    status: "signed",
    line_items: [
      { service_id: "s-001", name: "AI Voice Receptionist", price: 499, billing: "monthly", qty: 1 },
      { service_id: "s-005", name: "Build & Onboarding Fee", price: 1500, billing: "one_time", qty: 1 },
    ],
    build_fee: 1500,
    monthly_retainer: 499,
    created_at: dateOffset(35),
    sent_at: dateOffset(33),
    signed_at: dateOffset(30),
    declined_at: null,
    expires_at: null,
  },
  {
    id: "ag-003",
    deal_id: "d-014",
    number: "EA-2026-003",
    status: "signed",
    line_items: [
      { service_id: "s-004", name: "Elite Front Office", price: 999, billing: "monthly", qty: 1 },
      { service_id: "s-002", name: "SMS Lead Capture", price: 249, billing: "monthly", qty: 1 },
      { service_id: "s-005", name: "Build & Onboarding Fee", price: 2500, billing: "one_time", qty: 1 },
    ],
    build_fee: 2500,
    monthly_retainer: 1248,
    created_at: dateOffset(20),
    sent_at: dateOffset(17),
    signed_at: dateOffset(12),
    declined_at: null,
    expires_at: null,
  },
  {
    id: "ag-004",
    deal_id: "d-003",
    number: "EA-2026-004",
    status: "sent",
    line_items: [
      { service_id: "s-001", name: "AI Voice Receptionist", price: 499, billing: "monthly", qty: 1 },
      { service_id: "s-003", name: "Website Chatbot", price: 199, billing: "monthly", qty: 1 },
      { service_id: "s-005", name: "Build & Onboarding Fee", price: 1500, billing: "one_time", qty: 1 },
    ],
    build_fee: 1500,
    monthly_retainer: 698,
    created_at: dateOffset(8),
    sent_at: dateOffset(6),
    signed_at: null,
    declined_at: null,
    expires_at: dateOffset(-24),
  },
  {
    id: "ag-005",
    deal_id: "d-010",
    number: "EA-2026-005",
    status: "sent",
    line_items: [
      { service_id: "s-004", name: "Elite Front Office", price: 999, billing: "monthly", qty: 8 },
      { service_id: "s-005", name: "Build & Onboarding Fee", price: 1500, billing: "one_time", qty: 2 },
      { service_id: "s-006", name: "Custom CRM Integration", price: 750, billing: "one_time", qty: 1 },
    ],
    build_fee: 3750,
    monthly_retainer: 7992,
    created_at: dateOffset(4),
    sent_at: dateOffset(2),
    signed_at: null,
    declined_at: null,
    expires_at: dateOffset(-28),
  },
  {
    id: "ag-006",
    deal_id: "d-008",
    number: "EA-2026-006",
    status: "declined",
    line_items: [
      { service_id: "s-002", name: "SMS Lead Capture", price: 249, billing: "monthly", qty: 1 },
      { service_id: "s-005", name: "Build & Onboarding Fee", price: 1500, billing: "one_time", qty: 1 },
    ],
    build_fee: 1500,
    monthly_retainer: 249,
    created_at: dateOffset(20),
    sent_at: dateOffset(18),
    signed_at: null,
    declined_at: dateOffset(12),
    expires_at: null,
  },
];

export { SOURCES, OWNERS };

export type Role = "owner" | "admin" | "sales" | "developer" | "viewer";

export const ROLES: { key: Role; label: string; tagline: string }[] = [
  { key: "owner", label: "Owner", tagline: "Founder-level access. One per workspace." },
  { key: "admin", label: "Admin", tagline: "Manage everything except billing and ownership transfer." },
  { key: "sales", label: "Sales", tagline: "Run the pipeline. Edit own clients and agreements." },
  { key: "developer", label: "Developer", tagline: "Manage AI agents, builds, and active accounts." },
  { key: "viewer", label: "Read-only", tagline: "Look but don't touch. Great for accountants and advisors." },
];

export const ROLE_META: Record<
  Role,
  { label: string; tagline: string; color: string }
> = {
  owner:     { label: "Owner",     tagline: "Full access",                 color: "text-accent border-accent/40 bg-accent-soft" },
  admin:     { label: "Admin",     tagline: "Manage everything",            color: "text-violet border-violet/40 bg-violet/10" },
  sales:     { label: "Sales",     tagline: "Edit own clients & deals",     color: "text-cool border-cool/40 bg-cool/10" },
  developer: { label: "Developer", tagline: "Manage AI agents & builds",    color: "text-good border-good/40 bg-good/10" },
  viewer:    { label: "Read-only", tagline: "View only",                    color: "text-ink-mute border-ink-faint/40" },
};

export type Permission =
  | "view_clients"
  | "edit_clients"
  | "view_pipeline"
  | "move_deals"
  | "create_agreements"
  | "send_agreements"
  | "view_invoices"
  | "manage_services"
  | "view_team_performance"
  | "manage_agents"
  | "manage_team"
  | "manage_billing"
  | "manage_integrations";

export const PERMISSIONS: { key: Permission; label: string; group: string }[] = [
  { key: "view_clients",          label: "View clients",                group: "Clients" },
  { key: "edit_clients",          label: "Edit clients",                group: "Clients" },
  { key: "view_pipeline",         label: "View pipeline",               group: "Sales" },
  { key: "move_deals",            label: "Move deals between stages",   group: "Sales" },
  { key: "create_agreements",     label: "Create agreements",           group: "Sales" },
  { key: "send_agreements",       label: "Send agreements to clients",  group: "Sales" },
  { key: "view_invoices",         label: "View invoices & billing",     group: "Finance" },
  { key: "manage_services",       label: "Manage services catalog",     group: "Operations" },
  { key: "manage_agents",         label: "Manage AI agents",            group: "Operations" },
  { key: "view_team_performance", label: "View team leaderboard",       group: "Team" },
  { key: "manage_team",           label: "Manage team & roles",         group: "Admin" },
  { key: "manage_billing",        label: "Manage workspace billing",    group: "Admin" },
  { key: "manage_integrations",   label: "Connect integrations",        group: "Admin" },
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: PERMISSIONS.map((p) => p.key),
  admin: PERMISSIONS.filter((p) => !["manage_billing"].includes(p.key)).map((p) => p.key),
  sales: [
    "view_clients",
    "edit_clients",
    "view_pipeline",
    "move_deals",
    "create_agreements",
    "send_agreements",
    "view_team_performance",
  ],
  developer: [
    "view_clients",
    "view_pipeline",
    "manage_agents",
    "manage_services",
    "view_team_performance",
  ],
  viewer: [
    "view_clients",
    "view_pipeline",
    "view_invoices",
    "view_team_performance",
  ],
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  initials: string;
  joined_at: string;
  last_active_at: string;
  invite_status: "active" | "invited" | "suspended";
};

export const MOCK_USERS: User[] = [
  {
    id: "u-1",
    name: "Matthew Eichenberger",
    email: "matt@elite-ai-pros.com",
    role: "owner",
    initials: "ME",
    joined_at: dateOffset(180),
    last_active_at: dateOffset(0),
    invite_status: "active",
  },
  {
    id: "u-2",
    name: "Sarah Lin",
    email: "sarah@elite-ai-pros.com",
    role: "sales",
    initials: "SL",
    joined_at: dateOffset(95),
    last_active_at: dateOffset(0),
    invite_status: "active",
  },
  {
    id: "u-3",
    name: "Jake Morrison",
    email: "jake@elite-ai-pros.com",
    role: "developer",
    initials: "JM",
    joined_at: dateOffset(70),
    last_active_at: dateOffset(1),
    invite_status: "active",
  },
  {
    id: "u-4",
    name: "Tax & Books LLC",
    email: "accounting@taxandbooks.com",
    role: "viewer",
    initials: "TB",
    joined_at: dateOffset(45),
    last_active_at: dateOffset(7),
    invite_status: "active",
  },
  {
    id: "u-5",
    name: "Pending: Alex Vega",
    email: "alex@elite-ai-pros.com",
    role: "sales",
    initials: "AV",
    joined_at: dateOffset(1),
    last_active_at: dateOffset(1),
    invite_status: "invited",
  },
];

/** The "current" logged-in user — wire to real auth later. */
export const CURRENT_USER: User = MOCK_USERS[0];
