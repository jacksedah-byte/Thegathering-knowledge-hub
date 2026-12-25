import { Link } from "react-router";
import { AppShell } from "@/components/app-shell";
import { useTours } from "@/components/tour/tour-provider";
import {
  ClassificationBadge,
  DemoBadge,
  PageHeader,
  SectionLabel,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { roleLabel } from "@/lib/taxonomy";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  FileSignature,
  HelpCircle,
  Keyboard,
  Layers,
  LifeBuoy,
  Map,
  PlayCircle,
  ShieldCheck,
  Tag,
} from "lucide-react";

/* ------------------------------------------------------------------------- */
/* Content                                                                    */
/* ------------------------------------------------------------------------- */

const FIRST_STEPS = [
  {
    title: "Sign in",
    body: "Enter your company email and press Continue. We send a six-digit code to that address; type it in. If your account asks for a second step, enter the code the authenticator app shows. Never share a code with anyone.",
    to: "/auth",
    link: "Sign-in page",
    marker: "You stay signed in until you sign out, or until 30 minutes pass with no activity. The Hub warns you before it signs you out.",
  },
  {
    title: "Set your profile",
    body: "On your first sign-in a short dialog asks for your name, role or title, and team. Check the three fields, correct anything wrong, then press Next three times and Finish. Your lead sees these details in the onboarding table.",
    to: "/workspace",
    link: "My workspace",
    marker: "The dialog shows once. You can change your role and department later only through an administrator.",
  },
  {
    title: "Read the onboarding pack",
    body: "Open Onboarding. Work down the folders in order: Read first, Policies, Sign and return, Templates. Press a document title to read it, or the eye button to view the original file. Downloading needs permission: use Request download.",
    to: "/onboarding",
    link: "Onboarding pack",
    marker: "The green bar at the top shows how many documents are complete. Tick the circle beside an item when you finish it.",
  },
  {
    title: "Acknowledge the policies that apply",
    body: "Open a policy in the pack. Read it in full. Press Acknowledge. The Hub records your name, the version and the date. You do not need to tick these by hand: the acknowledgement does it.",
    to: "/policies",
    link: "Policies",
    marker: "A tick on a policy item is greyed out on purpose. Only an acknowledgement completes it.",
  },
  {
    title: "Sign what is sent to you",
    body: "Open Signatures. Anything waiting for you sits at the top and in your notifications. Open the request, read the whole document, then draw or type your signature, tick to agree and sign.",
    to: "/signatures",
    link: "Signatures",
    marker: "The document is frozen when it is sent. What you read is what you sign. When everyone has signed, we email you a link to the signed copy and its certificate.",
  },
  {
    title: "Learn the three places you will use most",
    body: "The Dashboard shows today: what needs you, the onboarding banner, your role shortcuts and recent records. My Workspace shows every task, record and acknowledgement tied to you. The Help menu, the question mark in the header, holds every guided tour.",
    to: "/dashboard",
    link: "Dashboard",
    marker: "Take the two-minute welcome tour once. Replay it any time from Help, or press the button at the top of this page.",
  },
];

type Area = {
  href: string;
  name: string;
  holds: string;
  doThis: string;
  who: string;
};

const AREAS: Area[] = [
  {
    href: "/dashboard",
    name: "Dashboard",
    holds: "Your day: outstanding actions, signed and returned documents, role shortcuts, shelves of recent records, announcements and the onboarding banner.",
    doThis: "Start here each morning. Open the first item under your actions. Use the role shortcuts for the four jobs your role does most.",
    who: "Everyone.",
  },
  {
    href: "/calendar",
    name: "Calendar",
    holds: "What you must do and when, from the Hub and GatherOS together: signatures, reviews, approvals, acknowledgements, renewals, onboarding steps, events, tasks and meetings.",
    doThis: "Check the week view for anything due. Add your own entries and choose who can see them. Use the scope switch to see a person, a team or everyone, where your role allows.",
    who: "Everyone. Team and company views need the right role.",
  },
  {
    href: "/onboarding",
    name: "Onboarding",
    holds: "The full joining pack in four folders, with the original files to download, your progress bar and, for leads, a table of each new person's progress.",
    doThis: "Read in order. Tick as you go. Acknowledge the policies. Sign anything in Sign and return.",
    who: "Everyone. The team table appears for leads and above.",
  },
  {
    href: "/documents",
    name: "Institutional library",
    holds: "Every record in the document register, with reference, type, owner, classification, status and version.",
    doThis: "Search or filter, then open a record to read it, see its versions, history and comments. Create or upload a document here if your role allows it.",
    who: "Everyone, but results only include records your role may read.",
  },
  {
    href: "/library",
    name: "Library",
    holds: "The same documents arranged two useful ways: by the role that receives them, and by purpose or file type.",
    doThis: "Choose a role to see that role's pack. Tick several documents and send them to one person together. Each opens through its own private link that expires.",
    who: "Everyone who sends or receives packs.",
  },
  {
    href: "/registers",
    name: "Registers & compliance",
    holds: "Structured registers: income and expenditure, expense claims, renewals, risks, decisions, funding, intellectual property, brand assets, sponsorships and retention.",
    doThis: "Open the tab you need. Add an entry where your role allows. Read the due dates in Renewals. Entries marked as demonstration data are samples and are not facts.",
    who: "Most roles can read; editing depends on the register.",
  },
  {
    href: "/knowledge",
    name: "Knowledge base",
    holds: "Short guides written for reading: who we are, who does what, how we run events, the systems we use and our operating principles.",
    doThis: "Spend your first hour here. If you are unsure how something is done, look here before you ask, then ask the assistant.",
    who: "Everyone.",
  },
  {
    href: "/policies",
    name: "Policies",
    holds: "The controlled policy repository. Each policy shows its current version. A superseded policy is never shown as current, and a draft is marked as not yet in force.",
    doThis: "Read the current version. Press Acknowledge when a policy asks for it. Open the versions panel to see what changed.",
    who: "Everyone. Creating a policy depends on your role.",
  },
  {
    href: "/contracts",
    name: "Contracts",
    holds: "The agreement register: type, counterparty, obligations, signature status and renewal date.",
    doThis: "Check the expiry column before a renewal meeting. Open an agreement to read it or send it for signature.",
    who: "Authorised officers only.",
  },
  {
    href: "/signatures",
    name: "Signatures",
    holds: "Every document sent for signature, who has signed, who is ready for their role's documents, and a record of every email sent.",
    doThis: "Anything waiting for you sits at the top. Open it, read it all, sign. To send one, open the document in the library and choose Send for signature.",
    who: "Everyone can sign their own. Sending depends on your role.",
  },
  {
    href: "/projects",
    name: "Projects & event archives",
    holds: "One space per platform, edition or commissioned event, grouped by stage: concept and planning, partnerships, finance, production, communications, post-event.",
    doThis: "Open the project, then the stage. Use the close-out checklist before you mark work finished. Day-to-day event tasks run in GatherOS; the Hub keeps the records.",
    who: "Members linked to the work.",
  },
  {
    href: "/templates",
    name: "Templates",
    holds: "Approved templates with placeholders to fill in, and a note on whether legal, financial or management review is needed before use.",
    doThis: "Always start from a template, never from an old copy. Fill in the placeholders, then save the result as a new document.",
    who: "Everyone who creates documents.",
  },
  {
    href: "/archives",
    name: "Archives",
    holds: "Completed and historical records, with metadata, versions and provenance intact.",
    doThis: "Search here for older work and earlier editions. Retention periods are minimums, not disposal dates.",
    who: "Everyone, within their classification.",
  },
  {
    href: "/workspace",
    name: "My workspace",
    holds: "Your tasks, the documents you own, your acknowledgements, your access details, notification settings and recent notifications.",
    doThis: "Clear your task list here. Mute a notification category if it is noise, but remember that muting never removes a task or an acknowledgement you owe.",
    who: "Everyone.",
  },
  {
    href: "/assistant",
    name: "Knowledge assistant",
    holds: "A search assistant that reads only the records your role may read and cites the document it used.",
    doThis: "Ask in plain words: “How do I claim expenses?” or “Who approves a sponsorship?” Follow the link it gives you and read the source.",
    who: "Everyone.",
  },
  {
    href: "/people",
    name: "People & engagement",
    holds: "Engagement records: leadership, personnel, collaborators, consultants, freelancers, volunteers, event personnel and external advisors.",
    doThis: "Open a person to see their engagement, dates and documents. Add an engagement where your role allows.",
    who: "Authorised officers only.",
  },
  {
    href: "/finance",
    name: "Finance & procurement",
    holds: "A record of approved budgets, commitments and financial reporting. It is not an accounting system: balances, reconciliations and bank records stay outside the Hub.",
    doThis: "Use it to find the approved figure or the signed commitment. Use Registers for the live transaction and claims lists.",
    who: "Authorised officers only.",
  },
  {
    href: "/brand",
    name: "Brand centre",
    holds: "Official logo files, colours, typeface, letterhead and the rules for using them.",
    doThis: "Download the file you need. Never redraw, recolour or retype the logo.",
    who: "Everyone.",
  },
  {
    href: "/admin",
    name: "Administration",
    holds: "Members and invitations, access requests, departments, access levels, content, connections and library updates.",
    doThis: "Invite a member, set their position and role, and set an end date for anyone temporary. Remove access the day an engagement ends.",
    who: "Super Administrator only.",
  },
  {
    href: "/portal",
    name: "Partner portal",
    holds: "Only the documents we have shared with your organisation, through private links.",
    doThis: "Open the shared link we sent you and read what is there. Ask your contact for a new link if it has expired.",
    who: "External partners.",
  },
];

const TASKS = [
  {
    title: "Find a document",
    steps: [
      "Press Ctrl + K, or ⌘ K on a Mac, or click Search repository in the header.",
      "Type at least two letters of the title, the reference (for example TGC-POL-007), a word from the content, a tag or an owner.",
      "Press a result to open it. Restricted records never appear in your results.",
    ],
    link: "/documents",
  },
  {
    title: "Open a document from a reference number",
    steps: [
      "Type the reference into the address bar as /ref/ and then the reference, for example /ref/TGC-POL-007.",
      "The Hub opens that document. If the reference does not exist, it searches for it instead.",
      "Use this in emails and messages so the reader lands on the exact record.",
    ],
    link: "/documents",
  },
  {
    title: "Create a document",
    steps: [
      "Press New document on the Dashboard, the library or your workspace.",
      "Give it a title, choose the type, classification and owner, and add the body.",
      "Save it. It starts as a draft, then goes for review before it is published. A published record is versioned: edits create a new version and keep the old one.",
    ],
    link: "/documents",
  },
  {
    title: "Fill a document in and send it for signature",
    steps: [
      "Open the NDA or agreement in the library.",
      "Choose Fill in, then answer the blanks for the person who will sign.",
      "Choose Create and send for signature. This makes a new draft and leaves the blanks empty for the new signer.",
      "Check the name and details on the new request, add the signer's email, then send.",
      "Open Signatures to follow it. When everyone has signed, the signed copy and certificate arrive by email.",
    ],
    link: "/signatures",
    marker:
      "If the send dialog warns that the document has no blanks, the signer has nothing to fill in. Add blanks to the document first.",
  },
  {
    title: "Acknowledge a policy",
    steps: [
      "Open the policy from Policies, the onboarding pack or your workspace task.",
      "Read the current version to the end.",
      "Press Acknowledge. Your name, the version and the date are stored. When a new version is published you are asked again.",
    ],
    link: "/policies",
  },
  {
    title: "Use a template",
    steps: [
      "Open Templates and find the right one for the job.",
      "Read the review note: some templates need legal, financial or management review before use.",
      "Fill in every placeholder, replace the examples, then save it as a new document with its own title and owner.",
    ],
    link: "/templates",
  },
  {
    title: "Send a pack of documents to one person",
    steps: [
      "Open the Library and choose the role the person is joining as.",
      "Tick the documents they should receive.",
      "Press Send and add their name and email. Each document opens through a private link that expires.",
      "Watch the delivery record in Signatures to see what was sent and when.",
    ],
    link: "/library",
  },
  {
    title: "Add something to your calendar",
    steps: [
      "Open Calendar and choose My calendar.",
      "Press Add entry, then give it a title, date and time.",
      "Choose who can see it: only you, your team or the company, where your role allows.",
      "Hub items, such as reviews and renewals, appear by themselves. You cannot delete those; finish the task instead.",
    ],
    link: "/calendar",
  },
  {
    title: "Ask the assistant a question",
    steps: [
      "Press the Ask the Hub chat button at the bottom right of the screen, or open Assistant.",
      "Ask in plain words and name the subject, for example “What is the expense limit for travel?”",
      "Read the answer, then open the document it cites. The assistant does not approve anything or make decisions.",
    ],
    link: "/assistant",
  },
];

const TROUBLE = [
  {
    title: "A page says I am not authorised",
    body: "Your role, your project assignment or the record's classification does not allow it. Ask your lead to confirm your position. Only an administrator can change a role.",
  },
  {
    title: "I was signed out in the middle of my work",
    body: "The Hub signs you out after 30 minutes without activity, after a warning. Sign in again; saved work is not lost. Keep the laptop locked when you step away.",
  },
  {
    title: "My verification code did not arrive",
    body: "Wait a minute, then press Send a new code. Check the spam folder. Codes expire, so use the newest one. If codes never arrive, your address may not be on the member list; ask an administrator.",
  },
  {
    title: "A document will not open, or a share link has expired",
    body: "Private links expire on purpose. Open the record from the library instead, or ask the sender for a new link. If a record is not listed, your role may not read it.",
  },
  {
    title: "The signature form has nothing to fill in",
    body: "The document was sent with its blanks already answered. Make a new draft with Fill in, then send that. The send dialog warns you when no blanks are left.",
  },
  {
    title: "I cannot see a page in the menu",
    body: "The menu shows only what your role may use. Administration appears for administrators only, and the partner portal replaces the menu for external partners.",
  },
];

/* ------------------------------------------------------------------------- */
/* Page                                                                       */
/* ------------------------------------------------------------------------- */

export default function GuidePage() {
  return (
    <AppShell>
      <GuideContent />
    </AppShell>
  );
}

/** Content sits inside AppShell so it can read the tour context. */
function GuideContent() {
  const { user } = useAuth();
  const { start, done } = useTours();
  const welcomeDone = done.includes("welcome");

  return (
    <>
      <PageHeader
        eyebrow="Start here · Site guide and map"
        title="How to use the Knowledge Hub"
        description="Every step from your first sign-in to your daily work, every area of the site and what it holds, and the labels you will see on the way. Read it once; come back when you need a task in detail."
        actions={
          <>
            <Button
              type="button"
              className="cursor-pointer rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
              onClick={() => start(welcomeDone ? "first-week" : "welcome")}
            >
              <PlayCircle className="mr-2 size-4" />
              {welcomeDone ? "Take the next tour" : "Start the welcome tour"}
            </Button>
            <Button asChild variant="outline" className="rounded-none">
              <Link to="/assistant">
                <BookOpen className="mr-2 size-4" /> Ask the assistant
              </Link>
            </Button>
          </>
        }
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 border-l-2 border-green pl-4">
            <p className="eyebrow text-navy/55">On this page</p>
            <ul className="mt-3 space-y-2 text-[0.72rem] text-navy">
              {[
                ["steps", "Your first six steps"],
                ["map", "The map of the Hub"],
                ["markers", "Markers and labels"],
                ["tasks", "Common tasks, step by step"],
                ["keys", "Shortcuts and link patterns"],
                ["trouble", "When something goes wrong"],
              ].map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="hover:text-green-dark hover:underline">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t border-border pt-4 text-[0.66rem] leading-5 text-muted-foreground">
              You are signed in as{" "}
              <span className="font-semibold text-navy">{roleLabel(user?.role)}</span>
              . Your role sets what you can see and change.
            </p>
          </div>
        </aside>

        <div className="min-w-0 space-y-14">
          {/* First steps */}
          <section id="steps" className="scroll-mt-28">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-green-dark" />
              <SectionLabel>Your first six steps</SectionLabel>
            </div>
            <p className="mt-3 max-w-2xl text-[0.78rem] leading-6 text-muted-foreground">
              Do these in order. Each one takes a few minutes, and each leaves a
              record so that your lead can see you are set up.
            </p>
            <ol className="mt-6 space-y-4">
              {FIRST_STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="relative grid gap-4 border border-border bg-card px-5 py-5 sm:grid-cols-[56px_1fr]"
                >
                  <div className="flex sm:flex-col sm:items-center">
                    <span className="flex size-11 items-center justify-center rounded-full bg-navy font-display text-sm font-bold text-green">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {index < FIRST_STEPS.length - 1 && (
                      <span aria-hidden="true" className="ml-3 hidden h-full w-px flex-1 bg-border sm:ml-0 sm:mt-2 sm:block" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-[0.95rem] font-bold text-deep-navy">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[0.76rem] leading-6 text-navy/80">{step.body}</p>
                    <p className="mt-2.5 flex gap-2 border-l-2 border-green/60 bg-green/[0.05] px-3 py-2 text-[0.7rem] leading-5 text-navy/80">
                      <Tag className="mt-0.5 size-3 shrink-0 text-green-dark" aria-hidden="true" />
                      <span>{step.marker}</span>
                    </p>
                    <Link
                      to={step.to}
                      className="mt-3 inline-flex items-center gap-1 font-display text-[0.68rem] font-semibold text-navy underline underline-offset-2 hover:text-green-dark"
                    >
                      {step.link} <ArrowRight className="size-3" />
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Map */}
          <section id="map" className="scroll-mt-28">
            <div className="flex items-center gap-2">
              <Map className="size-4 text-green-dark" />
              <SectionLabel>The map of the Hub</SectionLabel>
            </div>
            <p className="mt-3 max-w-2xl text-[0.78rem] leading-6 text-muted-foreground">
              Nineteen areas, what each one holds and the first thing to do in
              it. The menu in the header reaches thirteen of them. The rest sit
              in your account menu, in My Workspace or behind a shared link.
            </p>
            <div className="mt-6 overflow-x-auto border border-border">
              <table className="w-full min-w-[520px] border-collapse text-left">
                <thead className="hidden bg-navy text-paper md:table-header-group">
                  <tr>
                    <th className="px-4 py-2.5 font-display text-[0.66rem] font-semibold uppercase tracking-[0.08em]">Area</th>
                    <th className="px-4 py-2.5 font-display text-[0.66rem] font-semibold uppercase tracking-[0.08em]">What it holds</th>
                    <th className="px-4 py-2.5 font-display text-[0.66rem] font-semibold uppercase tracking-[0.08em]">Do this</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {AREAS.map((area) => (
                    <tr key={area.href} className="align-top">
                      <td className="px-4 py-4 md:w-[190px]">
                        <Link
                          to={area.href}
                          className="font-display text-[0.8rem] font-bold text-deep-navy underline-offset-2 hover:text-green-dark hover:underline"
                        >
                          {area.name}
                        </Link>
                        <p className="mt-1 font-mono text-[0.6rem] text-muted-foreground">{area.href}</p>
                        <p className="mt-1.5 text-[0.62rem] leading-4 text-navy/60">{area.who}</p>
                      </td>
                      <td className="px-4 py-4 text-[0.72rem] leading-6 text-navy/80">{area.holds}</td>
                      <td className="px-4 py-4 text-[0.72rem] leading-6 text-muted-foreground">{area.doThis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Markers */}
          <section id="markers" className="scroll-mt-28">
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-green-dark" />
              <SectionLabel>Markers and labels</SectionLabel>
            </div>
            <p className="mt-3 max-w-2xl text-[0.78rem] leading-6 text-muted-foreground">
              Small labels carry important meaning. Read them before you open,
              send or rely on a record.
            </p>

            <div className="mt-6 grid gap-px border border-border bg-border md:grid-cols-2">
              <div className="bg-card px-5 py-5">
                <p className="eyebrow text-navy/55">Classification</p>
                <ul className="mt-3 space-y-3 text-[0.72rem] leading-5 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <ClassificationBadge classification="internal" />
                    <span>Every member with a current engagement may read it.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ClassificationBadge classification="confidential" />
                    <span>Client, partner, financial or engagement material. Only the roles the access matrix allows.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ClassificationBadge classification="restricted" />
                    <span>Personal, contractual or sensitive records. Marked with a lock. The smallest group of readers.</span>
                  </li>
                </ul>
                <p className="mt-3 border-t border-border pt-3 text-[0.66rem] leading-5 text-muted-foreground">
                  The check happens on the server. A hidden record is also
                  unreadable if you guess its link.
                </p>
              </div>

              <div className="bg-card px-5 py-5">
                <p className="eyebrow text-navy/55">Document status</p>
                <ul className="mt-3 space-y-2 text-[0.72rem] leading-5 text-muted-foreground">
                  <li className="flex items-center gap-2"><StatusBadge status="draft" /><span>Not yet submitted. Not in force.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="submitted" /><span>Handed to a reviewer.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="under_review" /><span>Being checked. Do not rely on it yet.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="revision_requested" /><span>The reviewer asked for changes.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="approved" /><span>Accepted, not yet released.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="published" /><span>In force. This is the version to use.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="superseded" /><span>Replaced by a newer version. Read the new one.</span></li>
                  <li className="flex items-center gap-2"><StatusBadge status="archived" /><span>Kept for the record, not current.</span></li>
                </ul>
              </div>

              <div className="bg-card px-5 py-5">
                <p className="eyebrow text-navy/55">Other markers</p>
                <ul className="mt-3 space-y-2.5 text-[0.72rem] leading-5 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 size-2 shrink-0 rounded-full bg-green" aria-hidden="true" />
                    <span><strong className="font-semibold text-navy">Green dot on the bell:</strong> something is unread. Open it and the dot clears.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-[2px] w-4 shrink-0 bg-green" aria-hidden="true" />
                    <span><strong className="font-semibold text-navy">Green line under a menu item:</strong> the page you are on.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5"><DemoBadge /></span>
                    <span>Sample content for demonstration. Replace it before you rely on it.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 border border-border bg-paper px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy/60">Review</span>
                    <span>A task type in your list: review, acknowledgement, draft, renewal or signature.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 font-mono text-[0.6rem] text-muted-foreground">TGC-POL-007</span>
                    <span>A reference: TGC, the collection, then the number. Use it in emails and in /ref/ links.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-card px-5 py-5">
                <p className="eyebrow text-navy/55">What a circle means in the onboarding pack</p>
                <ul className="mt-3 space-y-2.5 text-[0.72rem] leading-5 text-muted-foreground">
                  <li className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#1A8F52]" /><span>Done, by you or by an acknowledgement.</span></li>
                  <li className="flex items-center gap-2"><span className="size-4 rounded-full border border-navy/30" aria-hidden="true" /><span>Not done. Press it to mark it done.</span></li>
                  <li className="flex items-center gap-2"><span className="size-4 rounded-full border border-navy/20 bg-muted" aria-hidden="true" /><span>Greyed out: only an acknowledgement completes this item.</span></li>
                  <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-navy/60" /><span>A lock icon, or a message that a record is restricted, means your role may not read it. Ask your lead, not the sender.</span></li>
                </ul>
              </div>
            </div>
          </section>

          {/* Tasks */}
          <section id="tasks" className="scroll-mt-28">
            <div className="flex items-center gap-2">
              <FileSignature className="size-4 text-green-dark" />
              <SectionLabel>Common tasks, step by step</SectionLabel>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {TASKS.map((task) => (
                <article key={task.title} className="border border-border bg-card px-5 py-5">
                  <h3 className="font-display text-[0.88rem] font-bold text-deep-navy">{task.title}</h3>
                  <ol className="mt-3 space-y-2 text-[0.72rem] leading-6 text-navy/80">
                    {task.steps.map((step, i) => (
                      <li key={step} className="flex gap-2.5">
                        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-navy/10 font-display text-[0.58rem] font-bold text-navy">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                  {task.marker && (
                    <p className="mt-3 border-l-2 border-green/60 bg-green/[0.05] px-3 py-2 text-[0.7rem] leading-5 text-navy/80">
                      {task.marker}
                    </p>
                  )}
                  <Link
                    to={task.link}
                    className="mt-3 inline-flex items-center gap-1 font-display text-[0.66rem] font-semibold text-navy hover:text-green-dark"
                  >
                    Open the page <ArrowRight className="size-3" />
                  </Link>
                </article>
              ))}
            </div>
          </section>

          {/* Keys */}
          <section id="keys" className="scroll-mt-28">
            <div className="flex items-center gap-2">
              <Keyboard className="size-4 text-green-dark" />
              <SectionLabel>Shortcuts and link patterns</SectionLabel>
            </div>
            <div className="mt-5 grid gap-px border border-border bg-border sm:grid-cols-2">
              {[
                ["⌘ K or Ctrl + K", "Open search from any page."],
                ["← and →", "Move back and forward in a guided tour."],
                ["Esc", "Leave a tour, close a dialog."],
                ["/documents?q=word", "Open the library with that search already filled in."],
                ["/ref/TGC-POL-007", "Open a record by its reference."],
                ["/sign/token", "A private signing request. Do not forward it."],
                ["/s/token", "A shared document link. It expires; ask for a new one."],
                ["/portal", "The partner portal, for external partners."],
              ].map(([key, note]) => (
                <div key={key} className="flex flex-col gap-1 bg-card px-4 py-3.5">
                  <code className="font-mono text-[0.7rem] font-semibold text-deep-navy">{key}</code>
                  <span className="text-[0.7rem] leading-5 text-muted-foreground">{note}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Trouble */}
          <section id="trouble" className="scroll-mt-28">
            <div className="flex items-center gap-2">
              <LifeBuoy className="size-4 text-green-dark" />
              <SectionLabel>When something goes wrong</SectionLabel>
            </div>
            <div className="mt-5 divide-y divide-border border border-border bg-card">
              {TROUBLE.map((item) => (
                <div key={item.title} className="flex gap-3 px-5 py-4">
                  <HelpCircle className="mt-0.5 size-4 shrink-0 text-navy/40" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-[0.78rem] font-semibold text-deep-navy">{item.title}</h3>
                    <p className="mt-1 text-[0.72rem] leading-6 text-muted-foreground">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-col gap-3 border-l-2 border-green bg-green/[0.05] px-4 py-3.5 text-[0.72rem] leading-6 text-navy/80 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Still stuck? Ask your lead first. For access, invitations or a
                missing page, email{" "}
                <a href="mailto:admin@thegatheringandco.online" className="font-semibold text-navy underline underline-offset-2">
                  admin@thegatheringandco.online
                </a>
                .
              </p>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-display text-[0.64rem] font-semibold text-navy">
                <CalendarCheck className="size-3.5" /> Tours at any time: Help menu
              </span>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
