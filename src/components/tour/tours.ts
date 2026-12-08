/**
 * Guided tours of the Knowledge Hub. Each step can open a page and point at part of the screen
 * (an element with a matching data-tour attribute). If that part isn't on screen, for example
 * on a phone, the step is shown in the middle of the screen instead.
 */
export type TourStep = {
  /** Page to open before showing the step. */
  route?: string;
  /** CSS selector of the element to highlight; leave out for a centred message. */
  target?: string;
  title: string;
  body: string;
};

export type Tour = {
  id: string;
  title: string;
  summary: string;
  /** Minutes, roughly. */
  minutes: number;
  /** Only shown to these roles; leave out for everyone except external partners. */
  roles?: string[];
  /** Offered on the last step. */
  next?: string;
  steps: TourStep[];
};

const HEADER = '[data-tour="page-header"]';
const ACTIONS = '[data-tour="page-actions"]';
const MAIN = "#main-content";

export const TOURS: Tour[] = [
  {
    id: "welcome",
    title: "Welcome to the Hub",
    next: "first-week",
    summary: "The main menu, search, the assistant, notifications and your account.",
    minutes: 2,
    steps: [
      { route: "/dashboard", title: "Welcome to the Knowledge Hub", body: "This is where The Gathering & Co. keeps its documents, policies, agreements, templates and records, and where you sign what's sent to you. This short tour shows you around. You can leave at any time and replay it from the Help menu." },
      { target: '[data-tour="nav"]', title: "The main menu", body: "Every part of the Hub is here: your Dashboard and Calendar, Onboarding, Documents and the Library, Registers, Knowledge, Policies, Contracts, Signatures, Projects, Templates and Archives. You only see what your role allows." },
      { target: '[data-tour="menu"]', title: "The menu on a small screen", body: "On a phone or narrow window, the main menu is behind this button." },
      { target: '[data-tour="search"]', title: "Search everything", body: "Find any document by title, reference, content, tag, owner or project. Press Ctrl + K (or ⌘ K on a Mac) from anywhere to open it." },
      { target: '[data-tour="assistant"]', title: "Ask the assistant", body: "Ask a question in plain words, such as \"How do I claim expenses?\" or \"Who approves a sponsorship?\", and get an answer drawn from our documents, with links to them." },
      { target: '[data-tour="notifications"]', title: "Notifications", body: "Documents waiting for your signature, reviews and approvals, new announcements and reminders appear here. A green dot means something is unread." },
      { target: HEADER, title: "Your dashboard", body: "Your starting point each day: what needs your attention, recent documents and announcements from the team." },
      { target: '[data-tour="account"]', title: "Your account", body: "Your workspace, two-step sign-in and signing out. To keep company records safe, the Hub warns you and then signs you out after 30 minutes without activity." },
      { target: '[data-tour="help"]', title: "Help is always here", body: "Open this menu to take any tour again, for example how to sign documents or find a template. Carry straight on with \"Your first week\", or finish here." },
    ],
  },
  {
    id: "first-week",
    title: "Your first week",
    next: "documents",
    summary: "Your onboarding pack, the documents to sign and where to read how we work.",
    minutes: 2,
    steps: [
      { route: "/onboarding", target: HEADER, title: "Your onboarding pack", body: "Everything we send to people joining us, with the original files to download. Tick each document off as you read or return it." },
      { target: MAIN, title: "Work through the list", body: "Open each item in turn. Policies are complete when you acknowledge them; the Hub records the date for you." },
      { route: "/signatures", target: HEADER, title: "Documents to sign", body: "Anything sent to you for signature is listed here and in your notifications. Open it, read it in full, then sign. When everyone has signed, you're emailed a link to the signed copy." },
      { route: "/knowledge", target: HEADER, title: "How we work", body: "Short, readable guides to the company: who does what, how we run events and the systems we use. A good place to spend your first hour." },
      { route: "/calendar", target: HEADER, title: "Your calendar", body: "What you're expected to do and when: signatures, reviews, onboarding steps, events and meetings, from the Hub and GatherOS together." },
    ],
  },
  {
    id: "documents",
    title: "Finding and using documents",
    summary: "The document library, the role-based Library and templates.",
    minutes: 2,
    steps: [
      { route: "/documents", target: HEADER, title: "The document library", body: "Every record in the company's register. Results only include what your role may read." },
      { target: ACTIONS, title: "Add or create", body: "Where your role allows, add a new document or upload a file here. New documents start as drafts and go through review before they're published." },
      { target: MAIN, title: "Search, filter and open", body: "Filter by type, project, owner or classification. Internal is for everyone in the company, Confidential for those who need it, and Restricted holds personal and financial records. Open a document to see its versions, history and comments." },
      { route: "/library", target: HEADER, title: "The Library", body: "Choose a role to see the documents that role receives, or browse by purpose or file type. Tick several and send them to one person together." },
      { route: "/templates", target: HEADER, title: "Templates", body: "Approved company templates with placeholders to fill in. Each says whether legal, financial or management review is needed before you use it. Always start from a template rather than an old copy." },
    ],
  },
  {
    id: "policies-knowledge",
    title: "Policies and how we work",
    summary: "Current policies, acknowledgements and the knowledge base.",
    minutes: 1,
    steps: [
      { route: "/policies", target: HEADER, title: "Policies", body: "The current version of every company policy. Old versions are kept but never shown as current. Draft policies are clearly marked and are not yet in force." },
      { target: MAIN, title: "Acknowledge what applies to you", body: "Some policies ask you to confirm you've read them. Open the policy and press Acknowledge this version; your acknowledgement is recorded with the date and version." },
      { route: "/knowledge", target: HEADER, title: "The knowledge base", body: "Written for reading rather than record-keeping: our structure, procedures, systems and operating principles. If you're unsure how something is done, look here or ask the assistant." },
    ],
  },
  {
    id: "projects-events",
    title: "Projects and events",
    summary: "Where each event's documents live, from planning to close-out.",
    minutes: 1,
    steps: [
      { route: "/projects", target: HEADER, title: "Projects and event archives", body: "Each platform, edition and commissioned event has its own space: concept and planning, partnerships, finance, production, communications and post-event material." },
      { target: MAIN, title: "Open a project", body: "Inside a project you'll find its documents grouped by stage, its lifecycle status and its close-out checklist. Day-to-day tasks for an event are run in GatherOS; the Hub keeps the records." },
      { route: "/archives", target: HEADER, title: "Archives", body: "Finished projects and older records stay searchable here, with their versions and history intact." },
    ],
  },
  {
    id: "signing",
    title: "Signing documents",
    summary: "How electronic signing works, and where your signed copies are.",
    minutes: 1,
    steps: [
      { route: "/signatures", target: HEADER, title: "Signatures", body: "Every document sent for signature and who has signed. Anything waiting for you is at the top and in your notifications." },
      { target: MAIN, title: "How to sign", body: "Open the request and read the whole document. Then draw your signature or type your name, tick to agree and sign. The content is frozen when it's sent, so what you sign can't change afterwards. When everyone has signed, you're emailed a link to the signed copy and its certificate." },
      { route: "/documents", target: ACTIONS, title: "Sending a document (if your role allows)", body: "To send a document for signature, open it in the library and choose Send for signature, then add the people who need to sign." },
    ],
  },
  {
    id: "admin",
    title: "Running the Hub (administrators)",
    summary: "Members, invitations, roles, positions and access.",
    minutes: 2,
    roles: ["admin"],
    steps: [
      { route: "/admin", target: HEADER, title: "Administration", body: "Members, invitations, access requests, departments, access levels, content and connections are all managed here." },
      { target: MAIN, title: "Inviting people", body: "Members → Invite a member. Choose a Position and the Hub suggests their role and department. Only @thegatheringandco.online addresses can join unless you tick Allow this non-company address." },
      { target: MAIN, title: "Changing or removing access", body: "Open a member to change their position, role or end date. Remove from the Hub signs them out everywhere immediately." },
      { target: MAIN, title: "Access levels", body: "The access matrix sets who may read, edit and delete Internal, Confidential and Restricted documents for each role." },
    ],
  },
];

export function toursFor(role?: string | null) {
  if (role === "partner") return [];
  return TOURS.filter((tour) => !tour.roles || (role ? tour.roles.includes(role) : false));
}
