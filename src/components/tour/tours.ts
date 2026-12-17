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
    summary: "The main menu, search, the assistant chat button, notifications and your account.",
    minutes: 2,
    steps: [
      { route: "/dashboard", title: "Welcome to the Knowledge Hub", body: "This is where The Gathering & Co. keeps its documents, policies, agreements, templates and records, and where you sign what's sent to you. This short tour shows you around. You can leave at any time and replay it from the Help menu." },
      { target: '[data-tour="nav"]', title: "The main menu", body: "Every part of the Hub is here: your Dashboard and Calendar, Onboarding, Documents and the Library, Registers, Knowledge, Policies, Contracts, Signatures, Projects, Templates and Archives. You only see what your role allows." },
      { target: '[data-tour="menu"]', title: "The menu on a small screen", body: "On a phone or narrow window, the main menu is behind this button." },
      { target: '[data-tour="search"]', title: "Search everything", body: "Find any document by title, reference, content, tag, owner or project. Press Ctrl + K (or ⌘ K on a Mac) from anywhere to open it." },
      { target: '[data-tour="assistant"]', title: "Ask the assistant", body: "Use the chat button at the bottom right. Ask a question in plain words, such as \"How do I claim expenses?\" or \"Who approves a sponsorship?\", and get an answer drawn from our documents, with links to them." },
      { target: '[data-tour="notifications"]', title: "Notifications", body: "Documents waiting for your signature, reviews and approvals, new announcements and reminders appear here. A green dot means something is unread." },
      { target: HEADER, title: "Your dashboard", body: "Your starting point each day: what needs your attention, recent documents and announcements from the team." },
      { target: '[data-tour="account"]', title: "Your account", body: "Your workspace, two-step sign-in and signing out. To keep company records safe, the Hub warns you and then signs you out after 30 minutes without activity." },
      { target: '[data-tour="help"]', title: "Help is always here", body: "Open this menu to take any tour again, for example how to sign documents or find a template. The full written guide, with every area, label and task in detail, is in your account menu under “How to use the Hub”. Carry straight on with \"Your first week\", or finish here." },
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
    next: "workspace",
    summary: "How electronic signing works, and where your signed copies are.",
    minutes: 1,
    steps: [
      { route: "/signatures", target: HEADER, title: "Signatures", body: "Every document sent for signature and who has signed. Anything waiting for you is at the top and in your notifications." },
      { target: MAIN, title: "How to sign", body: "Open the request and read the whole document. Then draw your signature or type your name, tick to agree and sign. The content is frozen when it's sent, so what you sign can't change afterwards. When everyone has signed, you're emailed a link to the signed copy and its certificate." },
      { route: "/documents", target: ACTIONS, title: "Sending a document (if your role allows)", body: "To send a document for signature, open it in the library and choose Send for signature, then add the people who need to sign." },
    ],
  },
  {
    id: "workspace",
    title: "Your workspace and tasks",
    summary: "Your task list, the records you own and your notification settings.",
    minutes: 1,
    next: "registers",
    steps: [
      { route: "/workspace", target: HEADER, title: "My workspace", body: "Your own view of the Hub: the three counters show outstanding tasks, records you own and policy acknowledgements on record. Everything here is tied to your account." },
      { target: MAIN, title: "Clear your task list", body: "Each task says what kind it is: review, approval, acknowledgement, draft, renewal or signature. Press it to go straight to the work. A task leaves the list when the work is done, not when you open it." },
      { target: MAIN, title: "Records you own", body: "Documents you created or own. A record is versioned, so an edit keeps the earlier version. If you leave, ownership must pass to someone else: ask an administrator." },
      { target: MAIN, title: "Notification settings", body: "Untick a category to mute it. Muting stops the message, never the obligation: a review task or an acknowledgement you owe stays in your list and in your calendar." },
      { target: '[data-tour="account"]', title: "Where to find it later", body: "My Workspace is the first item in your account menu, next to the Knowledge Assistant, the brand centre, People, Finance and Registers. Administrators also see the Administration Centre there." },
    ],
  },
  {
    id: "registers",
    title: "Registers, contracts and records",
    summary: "Live registers, agreements, people, finance and the archives.",
    minutes: 2,
    next: "calendar-assistant",
    steps: [
      { route: "/registers", target: HEADER, title: "Registers and compliance", body: "Structured lists you can trust to be current: income and expenditure, expense claims, renewals, risks, decisions, funding, intellectual property, brand assets, sponsorships and retention. Each has its own tab." },
      { target: MAIN, title: "Read the columns, then the row", body: "Owner, due date and status matter most. A renewal with a date close to today needs action. An entry marked Demonstration data is a sample: replace it before you rely on it." },
      { route: "/contracts", target: HEADER, title: "Contracts and agreements", body: "The agreement register: type, counterparty, obligations, signature status and renewal date. Open an agreement to read it, or to send it for signature. This register records documents; it does not create a binding agreement." },
      { route: "/people", target: HEADER, title: "People and engagement", body: "Engagement records, not a staff list: leadership, personnel, collaborators, consultants, freelancers, volunteers, event personnel and external advisors. Each record has dates and documents. This is restricted material." },
      { route: "/finance", target: HEADER, title: "Finance and procurement", body: "A documentary record of approved budgets, commitments and financial reporting. It is not an accounting system: balances, reconciliations and bank records stay outside the Hub. For live transactions and claims, use Registers." },
      { route: "/archives", target: HEADER, title: "Archives and retention", body: "Completed work and older records, searchable with their versions and history intact. A retention period is a minimum, not a date to dispose of a record." },
    ],
  },
  {
    id: "calendar-assistant",
    title: "Calendar and the assistant",
    summary: "What is due and when, and how to ask a question of our own documents.",
    minutes: 1,
    next: "admin",
    steps: [
      { route: "/calendar", target: HEADER, title: "Your calendar", body: "One view of what you must do and when, from the Hub and GatherOS together: signatures, reviews, approvals, acknowledgements, renewals, onboarding, events, tasks and meetings." },
      { target: MAIN, title: "Choose the scope", body: "Switch between My calendar, a team or everyone, where your role allows. Add your own entries and choose who can see them. Hub items appear by themselves; finish the task to clear them." },
      { route: "/assistant", target: HEADER, title: "The knowledge assistant", body: "Ask a question in plain words, for example “What is the expense limit for travel?” The answer comes only from records your role may read, and it cites the document it used." },
      { target: MAIN, title: "Check the source", body: "Open the cited document and read it. The assistant does not approve anything, does not treat an unsigned agreement as binding and does not make decisions for you." },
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
      { target: MAIN, title: "Keep the pack and library current", body: "Use the Library update and content panels to add new versions of the onboarding pack and to keep the library complete. A new version replaces the old one as current; the old one stays in the record." },
      { route: "/guide", target: HEADER, title: "The written guide", body: "Send new members to the site guide: it covers the first six steps, every area of the Hub, every label and the common tasks. It sits in the account menu for everyone." },
    ],
  },
];

export function toursFor(role?: string | null) {
  if (role === "partner") return [];
  return TOURS.filter((tour) => !tour.roles || (role ? tour.roles.includes(role) : false));
}
