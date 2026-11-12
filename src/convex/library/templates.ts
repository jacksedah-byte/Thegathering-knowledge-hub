/**
 * Structure for every template in the template library. The body of each
 * template is built from these sections, so each one opens with the headings
 * and prompts the finished document needs rather than a generic outline.
 */
type Spec = { use: string; sections: string[]; columns?: string[]; related?: string };

const T: Record<string, Spec> = {
  // Corporate and administration
  "Official Letter": { use: "Any formal letter sent on behalf of the organisation.", sections: ["Reference and date", "Recipient — name, title, organisation, address", "Subject line", "Opening — the purpose of the letter in one sentence", "Body — the facts, the request or the decision", "Next steps and contact", "Sign-off — name, title, signature"], related: "TGC-PACK-009 Letterhead" },
  "Internal Memorandum": { use: "Informing or asking for a decision internally.", sections: ["To, from, date, classification", "Subject", "Summary — what this memo is about in two lines", "Background", "Options considered", "Recommendation", "Decision required, by whom and by when", "Distribution"] },
  "Meeting Agenda": { use: "Every planned internal or partner meeting.", sections: ["Meeting, date, time, place or link", "Chair and note-taker", "Attendees and apologies", "Purpose of the meeting", "Items — timing, lead, paper, decision needed", "Any other business", "Date of the next meeting"] },
  "Meeting Minutes": { use: "Recording decisions and actions from a meeting.", sections: ["Meeting, date, attendees and apologies", "Minutes of the last meeting — confirmed or amended", "Matters arising", "Discussion and decisions, item by item", "Actions — owner and deadline", "Date of the next meeting", "Approved by the chair"] },
  "Decision Register": { use: "Logging institutional decisions so they can be traced.", sections: ["Instructions"], columns: ["Reference", "Date", "Decision", "Context", "Decision-maker", "Options considered", "Linked documents", "Review date", "Status"] },
  "Management Report": { use: "Monthly or quarterly reporting to leadership.", sections: ["Period covered", "Headlines", "Projects and events — status, risks, next steps", "Pipeline and partnerships", "Finance — summary reference (restricted annex)", "People and engagements", "Systems and records", "Risks and issues", "Priorities for the next period", "Decisions requested"] },
  "Organisational Profile": { use: "Introducing the organisation externally.", sections: ["Who we are", "What we do", "Track record (published figures only)", "Selected work", "Platforms", "How we work", "Leadership", "Contact"], related: "TGC-GOV-002 Organisational Profile" },
  "Company Capability Statement": { use: "Tenders, partnerships and supplier registration.", sections: ["Company summary", "Core capabilities", "Differentiators", "Past performance (on file only)", "Leadership", "Company data — registration, location, contacts", "Contact"], related: "TGC-PAR-001" },
  "Institutional Presentation": { use: "Presenting the organisation to partners or clients.", sections: ["Cover", "Who we are", "What we believe", "What we do", "How we work", "Track record", "Selected work", "Platforms", "Leadership", "Working together", "Contact"], related: "TGC-PACK-002 Company Information Deck" },
  "Handover Report": { use: "When someone leaves or changes role.", sections: ["Role and handover date", "Responsibilities and current status", "Open tasks and deadlines", "Decisions pending", "Key contacts and relationships", "Commitments made", "Where the records are", "Risks and issues", "Access to be transferred or removed", "Sign-off by both parties"], related: "TGC-OPS-010" },
  // Events and projects
  "Event Concept Note": { use: "Step 3 of the Event Concept Development SOP.", sections: ["Purpose", "Audience", "Format and experience", "Programme outline", "Partners and licences", "Delivery requirements", "Indicative budget and funding model", "Timeline", "Risks", "Measures of success", "Decision requested"], related: "TGC-OPS-001" },
  "Event Proposal": { use: "Proposals to clients and partners.", sections: ["Cover letter", "Understanding of the brief", "Our approach", "Programme and experience", "Scope of services, inclusions and exclusions", "Assumptions", "Timeline", "Team", "Investment and payment schedule", "Why The Gathering & Co.", "Validity and next steps"] },
  "Project Brief": { use: "Briefing the project team once a project is approved.", sections: ["Project and client", "Objectives", "Scope and deliverables", "Audience", "Key dates", "Team and responsibilities", "Budget reference", "Constraints and dependencies", "Approvals route", "Contacts"] },
  "Project Work Plan": { use: "Tracking workstreams and tasks.", sections: ["Instructions"], columns: ["Workstream", "Task", "Owner", "Start", "Due", "Depends on", "Status", "Notes"] },
  "Event Programme": { use: "The published or internal running order.", sections: ["Event, date, venue", "Session schedule — time, session, format, speakers, room", "Breaks and networking", "Speaker biographies", "Partner acknowledgements", "Practical information"] },
  "Event Production Plan": { use: "The operational plan for an event.", sections: ["Event overview", "Venue and site plan", "Technical requirements — AV, staging, lighting, power, internet", "Supplier schedule", "Crew and volunteer deployment", "Accreditation and access", "Health, safety and safeguarding", "Accessibility", "Load-in, rehearsal and load-out", "Contingencies", "Contact sheet"], related: "TGC-OPS-002" },
  "Event Run of Show": { use: "The minute-by-minute cue sheet.", sections: ["Instructions"], columns: ["Time", "Duration", "Item", "Location", "Lead", "Speaker or performer", "AV and lighting cue", "Stage management notes", "Contingency"] },
  "Event Risk Register": { use: "Every event, from planning onwards.", sections: ["Instructions"], columns: ["Risk", "Category", "Likelihood (1–5)", "Impact (1–5)", "Score", "Control", "Owner", "Status", "Review date"], related: "TGC-POL-020" },
  "Event Checklist": { use: "Tracking readiness in the weeks before an event.", sections: ["Instructions"], columns: ["Area", "Item", "Owner", "Due", "Done", "Notes"] },
  "Event Budget": { use: "Every event budget.", sections: ["Instructions"], columns: ["Section", "Line", "Budget", "Committed", "Actual", "Variance", "Owner", "Notes"], related: "TGC-TPL-004" },
  "Event Close-Out Report": { use: "Within 30 days of an event.", sections: ["Summary", "Objectives and results", "Attendance (with sources)", "Programme delivered", "Partners and sponsors", "Operations review", "Incidents and complaints", "Financial summary (restricted annex)", "Outstanding obligations", "Archive checklist"], related: "TGC-OPS-009" },
  "Post-Event Evaluation": { use: "Collecting and analysing feedback.", sections: ["Methods — surveys, interviews, observation", "Guest feedback", "Partner and sponsor feedback", "Team and volunteer feedback", "Analysis against objectives", "Recommendations"] },
  "Lessons Learned Report": { use: "After every debrief.", sections: ["What we set out to do", "What happened", "What went well", "What did not go well", "What surprised us", "What we will change — actions, owners, dates", "What we will keep", "Templates to update"], related: "TGC-TPL-010" },
  // Partnerships and fundraising
  "Partnership Proposal": { use: "Proposing an institutional or community partnership.", sections: ["Opening", "The opportunity", "Shared objectives", "Proposed partnership model", "Contributions from each side", "Brand and visibility", "Governance", "Timeline", "Next steps"], related: "TGC-OPS-003" },
  "Sponsorship Proposal": { use: "Approaching a sponsor.", sections: ["The event", "Audience profile (real figures only)", "Why sponsor", "Tiers and benefits", "Bespoke opportunities", "Track record", "Reporting", "Terms and next steps"], related: "TGC-OPS-004" },
  "Corporate Partnership Letter": { use: "A short letter opening or confirming a corporate partnership.", sections: ["Reference and date", "Recipient", "Purpose of the letter", "What we propose or confirm", "What each side contributes", "Next steps", "Sign-off"] },
  "Funding Opportunity Assessment": { use: "Deciding whether to pursue a funding opportunity.", sections: ["Funder and programme", "Fit with our work", "Eligibility check", "Amount and duration", "Effort required", "Partners needed", "Risks", "Recommendation", "Decision"], related: "TGC-PAR-002" },
  "Grant Application Checklist": { use: "Preparing a grant application.", sections: ["Instructions"], columns: ["Requirement", "Document", "Owner", "Due", "Status", "Location in the Hub"], related: "TGC-FIN-002" },
  "Donor Report": { use: "Reporting to a funder.", sections: ["Grant reference and period", "Summary", "Activities delivered", "Results against indicators", "Beneficiaries reached", "Challenges and adaptations", "Financial report (attached)", "Lessons", "Next steps", "Annexes"] },
  "Partnership Meeting Brief": { use: "Preparing for a partner meeting.", sections: ["Partner and attendees", "Purpose of the meeting", "Relationship history", "What we want from the meeting", "What they may want", "Key messages", "Risks and sensitivities", "Follow-up actions"] },
  "Institutional Collaboration Letter": { use: "Formalising collaboration with an institution.", sections: ["Reference and date", "Recipient", "Background", "Scope of collaboration", "Responsibilities", "Brand use", "Duration", "Contacts", "Sign-off"] },
  // People and engagement
  "Role Description": { use: "Every role we recruit for.", sections: ["Role, reports to, engagement type, location", "Purpose of the role", "Responsibilities", "What you bring", "Nice to have", "How to apply"], related: "TGC-PPL-001" },
  "Terms of Reference": { use: "Committees, working groups and advisory roles.", sections: ["Purpose", "Scope and authority", "Membership", "Meetings and quorum", "Decision-making", "Reporting", "Confidentiality", "Review"] },
  "Collaborator Engagement Letter": { use: "Engaging a project-based collaborator.", sections: ["Key terms — role, project, dates, scope, deliverables, fee, payment terms, expenses", "Nature of the engagement", "How we work", "Confidentiality", "Personal data", "Work you create", "Invoicing", "Changes and cancellation", "Ending the engagement", "Governing law", "Signatures"], related: "TGC-PACK-007" },
  "Volunteer Briefing": { use: "Briefing volunteers before an event.", sections: ["Welcome", "Your role and shift", "Before the day", "On the day", "Conduct and dress code", "Safety", "Safeguarding", "Data and photography", "Contacts", "Acknowledgement"], related: "TGC-TPL-008" },
  "Volunteer Assignment Sheet": { use: "Allocating volunteers to roles and shifts.", sections: ["Instructions"], columns: ["Name", "Role", "Shift start", "Shift end", "Post", "Lead", "Phone", "Briefed", "Checked in", "Notes"] },
  "Confidentiality Agreement": { use: "Short confidentiality undertakings for specific projects.", sections: ["Parties", "Purpose", "Confidential information", "Obligations", "Exceptions", "Duration", "Return of information", "Signatures"], related: "TGC-PACK-005" },
  "Non-Disclosure Agreement": { use: "Everyone with access to confidential information.", sections: ["Use the full Confidentiality, Non-Disclosure and Information Protection Agreement (TGC-PACK-005)"], related: "TGC-PACK-005" },
  "Onboarding Checklist": { use: "Tracking a new team member's onboarding.", sections: ["Instructions"], columns: ["Step", "Who", "By when", "Done"], related: "TGC-PACK-011" },
  "Exit and Handover Checklist": { use: "When an engagement ends.", sections: ["Instructions"], columns: ["Step", "Owner", "Date", "Done"], related: "TGC-OPS-010" },
  // Finance and procurement
  "Budget Template": { use: "Organisational and programme budgets.", sections: ["Instructions"], columns: ["Category", "Line", "Budget", "Actual", "Variance", "Notes"] },
  "Expense Claim Form": { use: "Claiming approved expenses.", sections: ["Instructions"], columns: ["Date", "Description", "Project", "Amount", "Receipt attached", "Approved by"], related: "TGC-FIN-003" },
  "Reimbursement Form": { use: "Reimbursing approved out-of-pocket costs.", sections: ["Instructions"], columns: ["Claimant", "Project", "Item", "Amount", "Payment method", "Approved by", "Paid on"] },
  "Purchase Request": { use: "Requesting a purchase before quotations are sought.", sections: ["Requester and project", "What is needed and why", "Specification", "Estimated cost and budget line", "Suggested suppliers", "Date needed", "Approval"], related: "TGC-OPS-007" },
  "Supplier Quotation Comparison": { use: "Comparing quotations above the threshold.", sections: ["Instructions"], columns: ["Supplier", "Price", "Quality", "Delivery", "Reliability", "Safety", "References", "Score", "Notes"], related: "TGC-POL-019" },
  "Invoice Register": { use: "Tracking invoices issued and received.", sections: ["Instructions"], columns: ["Invoice number", "Date", "Counterparty", "Project", "Amount", "Due date", "Status", "Paid on"] },
  "Payment Tracking Sheet": { use: "Tracking payments due and made.", sections: ["Instructions"], columns: ["Payee", "Project", "Amount", "Due", "Approved by", "Paid on", "Method", "Reference"] },
  "Financial Close-Out Template": { use: "Within 30 days of an event.", sections: ["Instructions"], columns: ["Line", "Budget", "Actual", "Variance", "Explanation"], related: "TGC-OPS-008" },
  // Communications and media
  "Press Release": { use: "Announcing news to the media.", sections: ["FOR IMMEDIATE RELEASE or embargo", "Headline", "Subheading", "Dateline — Nairobi, date", "Opening paragraph — who, what, when, where, why", "Quote from the Founder & CEO", "Supporting detail", "Partner quote (approved)", "About The Gathering & Co.", "Media contact"] },
  "Media Advisory": { use: "Inviting media to cover an event.", sections: ["What", "When", "Where", "Who", "Why it matters", "Interview and photo opportunities", "Accreditation", "Media contact"] },
  "Social Media Content Calendar": { use: "Planning posts across channels.", sections: ["Instructions"], columns: ["Date", "Channel", "Theme", "Copy", "Visual", "Link", "Owner", "Approved", "Posted"] },
  "Event Communications Plan": { use: "Every event's communications.", sections: ["Objectives", "Audiences", "Key messages", "Channels", "Timeline — before, during, after", "Partner and sponsor mentions", "Approvals", "Live coverage roles", "Measurement"] },
  "Newsletter Template": { use: "Our occasional newsletter, Notes from the room.", sections: ["Subject line and preview text", "Opening note", "Feature story", "Upcoming events", "From the blog", "Opportunities", "Sign-off and unsubscribe link"] },
  "Media Coverage Report": { use: "After an event or campaign.", sections: ["Summary", "Coverage list — outlet, date, headline, link, reach", "Social media reach (with sources)", "Key messages carried", "Lessons"] },
  "Photography Consent Form": { use: "Consent for photographs.", sections: ["Use the Photo, Video and Media Consent Form (TGC-PACK-016)"], related: "TGC-PACK-016" },
  "Video Consent Form": { use: "Consent for filming and interviews.", sections: ["Use the Photo, Video and Media Consent Form (TGC-PACK-016), and the speaker release for speakers"], related: "TGC-PACK-016" },
};

export function templateBody(title: string, description: string, requiresReview: string): string | null {
  const spec = T[title];
  if (!spec) return null;
  const review = requiresReview === "None" ? "Complete all placeholders before use." : `Requires ${requiresReview.toLowerCase()} before external use.`;
  const sections = spec.sections[0] === "Instructions"
    ? ""
    : `## Sections\n\n${spec.sections.map((s, i) => {
        const [h, p] = s.split(" — ");
        return `${i + 1}. **${h}**${p ? ` — ${p}` : ""} [complete]`;
      }).join("\n")}\n\n`;
  const columns = spec.columns
    ? `## Columns\n\n| ${spec.columns.join(" | ")} |\n| ${spec.columns.map(() => "---").join(" | ")} |\n| ${spec.columns.map(() => "[ ]").join(" | ")} |\n\nKeep one row per item. Do not delete columns; add notes in the last column.\n\n`
    : "";
  return `# ${title}

> Official template. ${review}

## Purpose

${description}

## When to use it

${spec.use}${spec.related ? `\n\nRelated: ${spec.related}.` : ""}

## Document reference

[Reference] · Version [0.1] · [Classification] · Owner [Name]

${sections}${columns}## Instructions

1. Duplicate this template rather than editing it.
2. Replace every square-bracket placeholder with confirmed information. Use only facts and figures on file.
3. Start from the Letterhead (TGC-PACK-009) for documents, so the logo, contact block, centred circular-logo watermark and navy footer band are in place.
4. Use Montserrat throughout: navy bold headings, ink body text and green for labels.
5. Confirm the reference, version, classification and owner, then route the draft for review in the Knowledge Hub.

## Approval

Prepared by: [Name] · Reviewed by: [Name] · Approved by: [Name] · Date: [Date]

---

The Gathering & Co. · Good things happen when people come together.`;
}
