import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

export const ROLES = {
  ADMIN: "admin",
  CEO: "ceo",
  OPS: "ops",
  LEAD: "lead",
  MANAGER: "manager",
  FINANCE: "finance",
  COMMS: "comms",
  PARTNERSHIPS: "partnerships",
  COLLABORATOR: "collaborator",
  VOLUNTEER: "volunteer",
  PARTNER: "partner",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.CEO),
  v.literal(ROLES.OPS),
  v.literal(ROLES.LEAD),
  v.literal(ROLES.MANAGER),
  v.literal(ROLES.FINANCE),
  v.literal(ROLES.COMMS),
  v.literal(ROLES.PARTNERSHIPS),
  v.literal(ROLES.COLLABORATOR),
  v.literal(ROLES.VOLUNTEER),
  v.literal(ROLES.PARTNER),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

export const classificationValidator = v.union(
  v.literal("internal"),
  v.literal("confidential"),
  v.literal("restricted"),
);

export const documentStatusValidator = v.union(
  v.literal("draft"),
  v.literal("submitted"),
  v.literal("under_review"),
  v.literal("revision_requested"),
  v.literal("approved"),
  v.literal("published"),
  v.literal("superseded"),
  v.literal("archived"),
);

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
      title: v.optional(v.string()),
      department: v.optional(v.string()),
      engagementEnd: v.optional(v.string()),
      accessRevoked: v.optional(v.boolean()),
      notificationMutes: v.optional(v.array(v.string())),
      /** Kinds of notice this person does not want by email (for example "digest" or "reminder"). */
      emailMutes: v.optional(v.array(v.string())),
      onboardedAt: v.optional(v.number()),
      /** The member sent their finished pack for approval at this time. */
      onboardingSubmittedAt: v.optional(v.number()),
      /** A Super Administrator approved the pack, so the wider library opens. */
      onboardingApprovedAt: v.optional(v.number()),
      onboardingApprovedBy: v.optional(v.string()),
      /** An address outside @thegatheringandco.online that the Super Administrator has allowed in. */
      externalAllowed: v.optional(v.boolean()),
      /** Guided tours this person has finished or skipped. */
      toursDone: v.optional(v.array(v.string())),
      /** Short personal note shown on the profile. */
      about: v.optional(v.string()),
      /** Chosen colour for the account avatar, as #rrggbb. */
      avatarColor: v.optional(v.string()),
      /** Display choices for this person: reading size, focus mode, calendar view, digest. */
      prefs: v.optional(
        v.object({
          readerSize: v.optional(v.string()),
          focus: v.optional(v.boolean()),
          calendarView: v.optional(v.string()),
          digest: v.optional(v.boolean()),
          compact: v.optional(v.boolean()),
        }),
      ),
      /** Duties from the role checklist that this person has ticked. */
      roleTasks: v.optional(v.array(v.string())),
    }).index("email", ["email"]), // index for the email. do not remove or modify

    /** A document sent to one or more people to sign. The content is frozen when sent. */
    signatureRequests: defineTable({
      documentId: v.id("documents"),
      documentRef: v.string(),
      documentTitle: v.string(),
      version: v.string(),
      contentSnapshot: v.string(),
      contentHash: v.string(), // SHA-256 of the snapshot, hex
      message: v.optional(v.string()),
      createdBy: v.string(),
      createdById: v.id("users"),
      createdByEmail: v.optional(v.string()),
      createdAt: v.number(),
      status: v.union(
        v.literal("pending"),
        v.literal("completed"),
        v.literal("declined"),
        v.literal("cancelled"),
      ),
      completedAt: v.optional(v.number()),
      closedReason: v.optional(v.string()),
      /** The details the sender filled in before sending (dates, names and so on). */
      fields: v.optional(v.array(v.object({ label: v.string(), value: v.string() }))),
      /** Set when an administrator corrects the signed copy. The fingerprint at signing is kept. */
      editedAt: v.optional(v.number()),
      editedBy: v.optional(v.string()),
      originalContentHash: v.optional(v.string()),
      /** One entry for each correction, so the change is on the record. */
      edits: v.optional(v.array(v.object({ at: v.number(), by: v.string(), changes: v.string() }))),
    })
      .index("by_status", ["status"])
      .index("by_document", ["documentId"]),

    /** One person asked to sign. They sign through a private link; no account is needed. */
    signatureSigners: defineTable({
      requestId: v.id("signatureRequests"),
      name: v.string(),
      email: v.string(),
      capacity: v.optional(v.string()), // e.g. "For the Company", "Collaborator"
      /** The role pack they are signing for (see lib/role-packs), chosen in "Signing as". */
      roleKey: v.optional(v.string()),
      order: v.number(),
      token: v.string(),
      status: v.union(v.literal("pending"), v.literal("signed"), v.literal("declined")),
      emailedAt: v.optional(v.number()),
      emailError: v.optional(v.string()),
      viewedAt: v.optional(v.number()),
      signedAt: v.optional(v.number()),
      signedName: v.optional(v.string()),
      signatureType: v.optional(v.union(v.literal("drawn"), v.literal("typed"))),
      signatureData: v.optional(v.string()), // PNG data URL when drawn
      userAgent: v.optional(v.string()),
      declinedAt: v.optional(v.number()),
      declineReason: v.optional(v.string()),
    })
      .index("by_request", ["requestId"])
      .index("by_token", ["token"])
      .index("by_email", ["email"]),

    /** Every email the Hub sends on someone's behalf: signature requests, reminders and document packs. */
    sentEmails: defineTable({
      kind: v.union(v.literal("signature"), v.literal("reminder"), v.literal("pack"), v.literal("starter-pack")),
      toName: v.string(),
      toEmail: v.string(),
      subject: v.string(),
      sentBy: v.string(),
      sentById: v.optional(v.id("users")),
      sentAt: v.number(),
      status: v.union(v.literal("sent"), v.literal("failed")),
      error: v.optional(v.string()),
      documents: v.array(v.object({ ref: v.string(), title: v.string(), action: v.union(v.literal("sign"), v.literal("read")) })),
      packLabel: v.optional(v.string()),
      signerId: v.optional(v.id("signatureSigners")),
      /** Signers whose signing links went out in this email (starter packs hold several). */
      signerIds: v.optional(v.array(v.id("signatureSigners"))),
      requestId: v.optional(v.id("signatureRequests")),
    })
      .index("by_sent", ["sentAt"])
      .index("by_email", ["toEmail"]),

    /** The connection to GatherOS and the website: the shared key and where each system lives. */
    tgcSettings: defineTable({
      key: v.string(),
      secret: v.optional(v.string()),
      peers: v.array(v.object({ name: v.string(), url: v.string(), connectedAt: v.optional(v.number()), lastSeenAt: v.optional(v.number()) })),
    }).index("by_key", ["key"]),
    /** Messages to the other systems, kept and retried until delivered. */
    tgcOutbox: defineTable({
      msgId: v.string(),
      to: v.string(),
      type: v.string(),
      payload: v.any(),
      status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
      attempts: v.number(),
      nextAt: v.number(),
      lastError: v.optional(v.string()),
      createdAt: v.number(),
      sentAt: v.optional(v.number()),
    }).index("by_status_next", ["status", "nextAt"]),
    /** Messages received from the other systems, recorded once by id. */
    tgcInbox: defineTable({
      msgId: v.string(),
      from: v.string(),
      type: v.string(),
      receivedAt: v.number(),
      status: v.union(v.literal("done"), v.literal("failed")),
      error: v.optional(v.string()),
    }).index("by_msg", ["msgId"]),

    /** Calendar entries people add themselves: meetings, deadlines, reminders, with who may see them. */
    calendarEntries: defineTable({
      title: v.string(),
      notes: v.optional(v.string()),
      start: v.number(),
      end: v.optional(v.number()),
      allDay: v.boolean(),
      /** Empty for entries the systems add themselves (for example, "send the starter pack"). */
      ownerId: v.optional(v.id("users")),
      ownerEmail: v.string(),
      ownerName: v.string(),
      audience: v.union(v.literal("private"), v.literal("founder"), v.literal("leadership"), v.literal("department"), v.literal("everyone")),
      department: v.optional(v.string()),
      assigneeEmails: v.array(v.string()),
      kind: v.optional(v.string()),
      done: v.optional(v.boolean()),
      createdAt: v.number(),
    })
      .index("by_start", ["start"])
      .index("by_owner", ["ownerEmail"]),

    /** Private calendar links: one per person, so a calendar app can subscribe to their items. */
    calendarFeeds: defineTable({
      userId: v.id("users"),
      email: v.string(),
      token: v.string(),
      createdAt: v.number(),
    })
      .index("by_token", ["token"])
      .index("by_user", ["userId"]),

    /** People's GatherOS details as last sent by GatherOS (role, department, status), by email. */
    osPeople: defineTable({
      email: v.string(),
      name: v.string(),
      roleTitle: v.optional(v.string()),
      department: v.optional(v.string()),
      status: v.string(),
      tier: v.optional(v.string()),
      updatedAt: v.number(),
    }).index("by_email", ["email"]),

    /** The organisation's public facts as last read from the website (one row, key "current"). */
    orgFacts: defineTable({
      key: v.string(),
      facts: v.any(),
      hash: v.string(),
      syncedAt: v.number(),
      changedAt: v.number(),
      lastError: v.optional(v.string()),
      lastErrorAt: v.optional(v.number()),
      changes: v.array(v.object({ at: v.number(), summary: v.string() })),
      /** When a website change last asked for a fresh reading (so several saves make one reading). */
      queuedAt: v.optional(v.number()),
    }).index("by_key", ["key"]),

    /**
     * The approver's sign-off on one version of a company document (policies, procedures, guides):
     * who approved it, their signature, when they signed and when the document takes effect.
     * A new version needs a new sign-off.
     */
    documentSignOffs: defineTable({
      documentId: v.id("documents"),
      ref: v.string(),
      version: v.string(),
      userId: v.id("users"),
      name: v.string(),
      title: v.string(),
      email: v.string(),
      /** PNG data URL of the signature (saved, drawn or from a photo); absent for a typed signature. */
      signature: v.optional(v.string()),
      signatureType: v.union(v.literal("image"), v.literal("typed")),
      signedAt: v.number(),
      /** When the document takes effect: the moment of signing, or a later date chosen when signing. */
      effectiveAt: v.number(),
      note: v.optional(v.string()),
      /** SHA-256 of the text that was signed off, so later edits are visible. */
      contentHash: v.string(),
      revokedAt: v.optional(v.number()),
      revokedBy: v.optional(v.string()),
    })
      .index("by_document", ["documentId"])
      .index("by_ref", ["ref"]),

    /** Hub-wide settings kept as simple key/value pairs (e.g. days new members have to sign). */
    hubSettings: defineTable({ key: v.string(), value: v.any(), updatedAt: v.number(), updatedBy: v.optional(v.string()) }).index("by_key", ["key"]),

    /** A member's own signature, saved once and used whenever they sign. Stored as clean ink on a transparent background. */
    savedSignatures: defineTable({
      userId: v.id("users"),
      email: v.string(),
      /** PNG data URL: the ink only, background removed, cropped tight. */
      image: v.string(),
      width: v.number(),
      height: v.number(),
      updatedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_email", ["email"]),

    /** The documents sent to someone after they signed the NDA, as one pack for their role. */
    starterPacks: defineTable({
      email: v.string(),
      name: v.string(),
      roleKey: v.string(),
      sentAt: v.number(),
      sentBy: v.string(),
      documents: v.array(v.object({ ref: v.string(), title: v.string(), action: v.union(v.literal("sign"), v.literal("read")) })),
      /** Everything to sign must be signed by this time, or the person's Hub access is paused. */
      dueAt: v.optional(v.number()),
      /** Sent by the Hub itself when the person's company address joined. */
      auto: v.optional(v.boolean()),
      /** When the last document to sign came back signed. */
      completedAt: v.optional(v.number()),
      /** When access was paused for missing the deadline. */
      onHoldAt: v.optional(v.number()),
      /** Reminders already sent, as days before the deadline (3, 1, 0). */
      reminders: v.optional(v.array(v.number())),
      /** Who last gave more time. */
      extendedBy: v.optional(v.string()),
    }).index("by_email", ["email"]),

    /** A document reviewed and edited for one person before their pack goes out. Used in place of the standard text when sent. */
    starterPackDrafts: defineTable({
      email: v.string(),
      documentId: v.id("documents"),
      ref: v.string(),
      /** The full text this person will receive, with their details filled in. */
      content: v.string(),
      /** The version of the document the edit was made on. */
      version: v.optional(v.string()),
      updatedBy: v.string(),
      updatedAt: v.number(),
    })
      .index("by_email", ["email"])
      .index("by_email_document", ["email", "documentId"]),

    /** Permission to download, print or export, given by the Super Administrator. No document means every document. */
    downloadGrants: defineTable({
      userId: v.id("users"),
      email: v.string(),
      name: v.string(),
      documentId: v.optional(v.id("documents")),
      ref: v.optional(v.string()),
      expiresAt: v.optional(v.number()),
      grantedBy: v.string(),
      grantedAt: v.number(),
      note: v.optional(v.string()),
      revokedAt: v.optional(v.number()),
      revokedBy: v.optional(v.string()),
    })
      .index("by_user", ["userId"]),

    /** A member asking to download a document (or everything), for the Super Administrator to decide. */
    downloadRequests: defineTable({
      userId: v.id("users"),
      email: v.string(),
      name: v.string(),
      documentId: v.optional(v.id("documents")),
      ref: v.optional(v.string()),
      title: v.optional(v.string()),
      reason: v.string(),
      status: v.union(v.literal("pending"), v.literal("approved"), v.literal("declined")),
      createdAt: v.number(),
      decidedBy: v.optional(v.string()),
      decidedAt: v.optional(v.number()),
      grantId: v.optional(v.id("downloadGrants")),
    })
      .index("by_status", ["status"])
      .index("by_user", ["userId"]),

    /** Access levels: what each role may read, edit and delete at each classification. */
    accessPolicy: defineTable({
      role: v.string(),
      classification: v.string(),
      read: v.boolean(),
      edit: v.boolean(),
      delete: v.boolean(),
      updatedBy: v.string(),
      updatedAt: v.number(),
    }).index("by_role_classification", ["role", "classification"]),

    /** People invited by an administrator, with the role they get when they first sign in. */
    invitations: defineTable({
      email: v.string(), // lower case
      name: v.optional(v.string()),
      role: roleValidator,
      title: v.optional(v.string()),
      department: v.optional(v.string()),
      engagementEnd: v.optional(v.string()),
      invitedBy: v.string(),
      invitedAt: v.number(),
      emailedAt: v.optional(v.number()),
      emailError: v.optional(v.string()),
      acceptedAt: v.optional(v.number()),
      acceptedUserId: v.optional(v.id("users")),
      cancelledAt: v.optional(v.number()),
      /** The Super Administrator allowed this address although it is not a company address. */
      allowExternal: v.optional(v.boolean()),
    }).index("by_email", ["email"]),

    /** Live registers kept in the Hub: risks, decisions, sponsorship, income and expenditure, claims, renewals, data requests, complaints. */
    registerEntries: defineTable({
      register: v.string(),
      data: v.any(),
      projectId: v.optional(v.id("projects")),
      gatherosUrl: v.optional(v.string()),
      documentRefs: v.optional(v.array(v.string())),
      createdBy: v.string(),
      createdById: v.optional(v.id("users")),
      createdAt: v.number(),
      updatedBy: v.optional(v.string()),
      updatedAt: v.number(),
    }).index("by_register", ["register"]),

    /** Expiring links for people outside the team, with a log of opens. */
    shareLinks: defineTable({
      documentId: v.id("documents"),
      token: v.string(),
      label: v.optional(v.string()),
      recipientEmail: v.optional(v.string()),
      /** The person may download the file from this link (given by the Super Administrator). Off by default. */
      allowDownload: v.optional(v.boolean()),
      expiresAt: v.number(),
      revoked: v.boolean(),
      createdBy: v.string(),
      createdById: v.id("users"),
      createdAt: v.number(),
      views: v.number(),
      lastViewedAt: v.optional(v.number()),
      /** The document text with the recipient's details filled in when it was sent in a pack. */
      filledContent: v.optional(v.string()),
      /** The recipient whose details were filled into the text. */
      filledFor: v.optional(v.string()),
      filledAt: v.optional(v.number()),
    })
      .index("by_token", ["token"])
      .index("by_document", ["documentId"]),
    shareEvents: defineTable({
      documentId: v.id("documents"),
      kind: v.string(), // email · link_created · link_opened · link_revoked · portal_granted · portal_revoked
      detail: v.string(),
      by: v.optional(v.string()),
      at: v.number(),
    }).index("by_document", ["documentId"]),
    /** Documents shared with a partner or sponsor account through the portal. */
    portalAccess: defineTable({
      userId: v.id("users"),
      documentId: v.id("documents"),
      grantedBy: v.string(),
      grantedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_document", ["documentId"]),

    favourites: defineTable({ userId: v.id("users"), documentId: v.id("documents"), at: v.number() })
      .index("by_user", ["userId"])
      .index("by_user_document", ["userId", "documentId"]),
    /** The organisation's departments, managed in Administration. Members and sharing pick from this list. */
    departments: defineTable({ name: v.string(), description: v.optional(v.string()), order: v.number(), createdAt: v.number() }).index("by_order", ["order"]),
    /** Who opened a record that was shared with specific people, departments or roles. */
    shareReceipts: defineTable({ documentId: v.id("documents"), userId: v.id("users"), firstOpenedAt: v.number(), lastOpenedAt: v.number(), opens: v.number() })
      .index("by_document", ["documentId"])
      .index("by_document_user", ["documentId", "userId"]),
    recentViews: defineTable({ userId: v.id("users"), documentId: v.id("documents"), at: v.number() })
      .index("by_user", ["userId"])
      .index("by_user_document", ["userId", "documentId"]),
    /** Reminders already sent, so the daily job never repeats one. */
    reminderLog: defineTable({ key: v.string(), at: v.number() }).index("by_key", ["key"]),
    /** Saved library views: a name and the filters a member chose. */
    savedViews: defineTable({
      userId: v.id("users"),
      name: v.string(),
      filters: v.string(),
      createdAt: v.number(),
    }).index("by_user", ["userId"]),

    /** One device per row: the browser push address the Hub sends alerts to. */
    pushSubscriptions: defineTable({
      userId: v.id("users"),
      endpoint: v.string(),
      p256dh: v.string(),
      auth: v.string(),
      ua: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_endpoint", ["endpoint"]),
    /** Two-step sign-in (authenticator app) for administrators. */
    mfa: defineTable({ userId: v.id("users"), secret: v.string(), enabled: v.boolean(), createdAt: v.number() }).index("by_user", ["userId"]),
    mfaSessions: defineTable({ sessionId: v.string(), userId: v.id("users"), verifiedAt: v.number() }).index("by_session", ["sessionId"]),

    documents: defineTable({
      title: v.string(),
      ref: v.string(),
      category: v.string(),
      subcategory: v.optional(v.string()),
      description: v.string(),
      content: v.optional(v.string()),
      owner: v.string(),
      department: v.string(),
      projectId: v.optional(v.id("projects")),
      projectName: v.optional(v.string()),
      status: documentStatusValidator,
      classification: classificationValidator,
      retentionCategory: v.string(),
      retentionYears: v.number(),
      reviewDate: v.optional(v.string()),
      version: v.string(),
      fileFormat: v.string(),
      fileSize: v.optional(v.number()),
      tags: v.array(v.string()),
      relatedRefs: v.optional(v.array(v.string())),
      requiresAck: v.boolean(),
      approvedBy: v.optional(v.string()),
      approvedAt: v.optional(v.number()),
      publishedAt: v.optional(v.number()),
      createdBy: v.optional(v.id("users")),
      lastModifiedBy: v.string(),
      lastModifiedAt: v.number(),
      archivedAt: v.optional(v.number()),
      legalHold: v.optional(v.boolean()),
      accessRoles: v.optional(v.array(v.string())),
      /** Named people who may open the record. With roles and departments, these limit who sees it. */
      accessUsers: v.optional(v.array(v.id("users"))),
      /** When a named person's access ends (timestamp), keyed by their account id. */
      accessUntil: v.optional(v.record(v.string(), v.number())),
      /** SHA-256 of the uploaded file, used to warn about duplicates. */
      contentHash: v.optional(v.string()),
      /** Departments (as written on each member's profile) whose members may open the record. */
      accessDepartments: v.optional(v.array(v.string())),
      /** Set on records created by a folder or ZIP import, so a batch can be found together. */
      importBatch: v.optional(v.string()),
      /** Where the file sat inside the imported folder or ZIP, e.g. "Contracts/2026". */
      sourcePath: v.optional(v.string()),
      /** One of the 15 library folders ("01".."15"); derived from the collection when absent. */
      folder: v.optional(v.string()),
      /** What the document is for (pre-engagement, onboarding and so on); worked out from the reference when absent. */
      stages: v.optional(v.array(v.string())),
      approvalAuthority: v.optional(v.string()),
      effectiveDate: v.optional(v.string()),
      /** Ordered approval steps: each person approves in turn before the record is approved. */
      approvalChain: v.optional(
        v.array(
          v.object({
            userId: v.id("users"),
            name: v.string(),
            status: v.union(v.literal("pending"), v.literal("approved"), v.literal("changes_requested")),
            at: v.optional(v.number()),
            note: v.optional(v.string()),
          }),
        ),
      ),
      /** When true, only Super Administrators and the people in `editors` may edit. */
      editRestricted: v.optional(v.boolean()),
      editors: v.optional(v.array(v.id("users"))),
      currentFile: v.optional(v.object({ storageId: v.id("_storage"), version: v.string(), generatedAt: v.number() })),
      fileText: v.optional(v.string()),
      storageId: v.optional(v.id("_storage")),
      fileName: v.optional(v.string()),
      /** Original files published with the record (for example the information pack), served from /library. */
      files: v.optional(
        v.array(v.object({ label: v.string(), url: v.string(), format: v.string() })),
      ),
      demo: v.boolean(),
    })
      .index("by_ref", ["ref"])
      .index("by_category", ["category"])
      .index("by_status", ["status"])
      .index("by_project", ["projectId"])
      .index("by_last_modified", ["lastModifiedAt"])
      .index("by_classification", ["classification"])
      .index("by_hash", ["contentHash"]),

    documentVersions: defineTable({
      documentId: v.id("documents"),
      version: v.string(),
      notes: v.string(),
      content: v.optional(v.string()),
      changedBy: v.string(),
      createdAt: v.number(),
      status: v.optional(v.string()),
    }).index("by_document", ["documentId"]),

    approvals: defineTable({
      documentId: v.id("documents"),
      reviewer: v.string(),
      reviewerId: v.optional(v.id("users")),
      decision: v.string(),
      comments: v.optional(v.string()),
      version: v.string(),
      createdAt: v.number(),
    }).index("by_document", ["documentId"]),

    comments: defineTable({
      documentId: v.id("documents"),
      author: v.string(),
      authorId: v.optional(v.id("users")),
      body: v.string(),
      createdAt: v.number(),
    }).index("by_document", ["documentId"]),

    acknowledgements: defineTable({
      documentId: v.id("documents"),
      userId: v.id("users"),
      userName: v.string(),
      version: v.string(),
      acknowledgedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_document", ["documentId"])
      .index("by_user_document", ["userId", "documentId"]),

    auditLogs: defineTable({
      actor: v.string(),
      actorId: v.optional(v.id("users")),
      action: v.string(),
      targetType: v.string(),
      targetId: v.optional(v.string()),
      detail: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_created", ["createdAt"]),

    notifications: defineTable({
      title: v.string(),
      body: v.string(),
      kind: v.string(),
      link: v.optional(v.string()),
      audienceRole: v.optional(v.string()),
      /** One named member, for personal notices such as an approved pack. */
      audienceUser: v.optional(v.id("users")),
      readBy: v.array(v.id("users")),
      createdAt: v.number(),
    }).index("by_created", ["createdAt"]),

    projects: defineTable({
      name: v.string(),
      slug: v.string(),
      programmeType: v.string(),
      lifecycle: v.string(),
      year: v.optional(v.string()),
      description: v.string(),
      audience: v.optional(v.string()),
      location: v.optional(v.string()),
      lead: v.string(),
      partners: v.array(v.string()),
      archiveChecklist: v.array(
        v.object({ label: v.string(), complete: v.boolean() }),
      ),
      demo: v.boolean(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_lifecycle", ["lifecycle"]),

    contracts: defineTable({
      title: v.string(),
      ref: v.string(),
      type: v.string(),
      counterparty: v.string(),
      projectName: v.optional(v.string()),
      owner: v.string(),
      startDate: v.optional(v.string()),
      expiryDate: v.optional(v.string()),
      renewalDate: v.optional(v.string()),
      value: v.optional(v.number()),
      currency: v.optional(v.string()),
      paymentTerms: v.optional(v.string()),
      deliverables: v.optional(v.string()),
      signatureStatus: v.string(),
      status: v.string(),
      classification: classificationValidator,
      demo: v.boolean(),
      notes: v.optional(v.string()),
      updatedAt: v.number(),
    })
      .index("by_ref", ["ref"])
      .index("by_expiry", ["expiryDate"]),

    knowledgeArticles: defineTable({
      section: v.string(),
      title: v.string(),
      slug: v.string(),
      summary: v.string(),
      body: v.string(),
      status: v.string(),
      order: v.number(),
      updatedAt: v.number(),
    })
      .index("by_section", ["section"])
      .index("by_slug", ["slug"]),

    templates: defineTable({
      title: v.string(),
      category: v.string(),
      description: v.string(),
      format: v.string(),
      requiresReview: v.string(),
      body: v.string(),
      updatedAt: v.number(),
    }).index("by_category", ["category"]),

    systems: defineTable({
      name: v.string(),
      purpose: v.string(),
      capabilities: v.array(v.string()),
      intendedUsers: v.string(),
      accessLevel: v.string(),
      administrator: v.string(),
      status: v.string(),
      documentation: v.string(),
    }).index("by_name", ["name"]),

    positions: defineTable({
      title: v.string(),
      reportsTo: v.string(),
      holder: v.string(),
      responsibilities: v.array(v.string()),
      category: v.string(),
      order: v.number(),
    }).index("by_order", ["order"]),

    retentionRules: defineTable({
      category: v.string(),
      period: v.string(),
      basis: v.string(),
      notes: v.string(),
      order: v.number(),
    }).index("by_order", ["order"]),

    engagements: defineTable({
      personName: v.string(),
      category: v.string(),
      projectName: v.string(),
      role: v.string(),
      reportingTo: v.string(),
      startDate: v.string(),
      endDate: v.string(),
      scope: v.string(),
      agreementStatus: v.string(),
      policyAcks: v.array(v.string()),
      accessLevel: v.string(),
      status: v.string(),
      demo: v.boolean(),
    }).index("by_status", ["status"]),

    /** Each person's progress through the information pack. */
    onboardingProgress: defineTable({
      userId: v.id("users"),
      ref: v.string(),
      completedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_ref", ["userId", "ref"]),

    announcements: defineTable({
      title: v.string(),
      body: v.string(),
      category: v.string(),
      author: v.string(),
      pinned: v.boolean(),
      publishedAt: v.number(),
    }).index("by_published", ["publishedAt"]),

    accessRequests: defineTable({
      documentId: v.id("documents"),
      userId: v.id("users"),
      userName: v.string(),
      reason: v.string(),
      status: v.string(),
      createdAt: v.number(),
    }).index("by_status", ["status"]),

    fundingOpportunities: defineTable({
      ref: v.string(),
      funder: v.string(),
      programme: v.string(),
      description: v.string(),
      eligibility: v.string(),
      amountRange: v.string(),
      geographicScope: v.string(),
      deadline: v.string(),
      requiredDocumentation: v.string(),
      status: v.string(),
      owner: v.string(),
      nextAction: v.string(),
      outcome: v.string(),
      lessons: v.string(),
      documentRefs: v.array(v.string()),
      demo: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_ref", ["ref"])
      .index("by_status", ["status"])
      .index("by_deadline", ["deadline"]),

    ipAssets: defineTable({
      ref: v.string(),
      name: v.string(),
      assetType: v.string(),
      creator: v.string(),
      creationDate: v.string(),
      projectName: v.string(),
      ownership: v.string(),
      copyright: v.string(),
      licence: v.string(),
      usageRestrictions: v.string(),
      publicationStatus: v.string(),
      permissionStatus: v.string(),
      sourceFile: v.string(),
      finalFile: v.string(),
      documentRefs: v.array(v.string()),
      demo: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_ref", ["ref"])
      .index("by_created", ["createdAt"]),

    brandAssets: defineTable({
      ref: v.string(),
      name: v.string(),
      assetType: v.string(),
      format: v.string(),
      version: v.string(),
      status: v.string(),
      owner: v.string(),
      usageNotes: v.string(),
      documentRef: v.optional(v.string()),
      demo: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_ref", ["ref"])
      .index("by_created", ["createdAt"]),

    financeRecords: defineTable({
      ref: v.string(),
      projectName: v.string(),
      financialYear: v.string(),
      recordType: v.string(),
      counterparty: v.string(),
      amount: v.optional(v.number()),
      currency: v.string(),
      fundingSource: v.string(),
      budgetCategory: v.string(),
      paymentStatus: v.string(),
      approvalStatus: v.string(),
      responsible: v.string(),
      documentRef: v.optional(v.string()),
      demo: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_ref", ["ref"])
      .index("by_created", ["createdAt"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
