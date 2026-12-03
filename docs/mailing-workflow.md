# Mailing and AI-assisted email workflow

## Status and scope

This is a framework-neutral design blueprint for the Vole starter repository.
Vole does not currently contain a running application, mail account, API,
database, queue, or AI integration. The examples below describe proposed
contracts and lifecycle stages; they do not configure an account or send mail.

The default domain event is `mail.received`: it represents an inbound message
ready for processing. This is the best starting event for an email-handling
workflow because it can drive triage, classification, and a draft response.
Seeded events must be marked as test data and must never trigger delivery.

## Mail account and provider boundary

Use the company's approved mail provider and a dedicated mailbox, for example
`support@company.example` (illustrative only). The actual address, SMTP host,
port, authentication method, and receiving mechanism must come from the
company's mail administrator. Do not copy production credentials into source,
seed files, logs, or this document.

An SMTP relay handles **outbound delivery**; it does not, by itself, receive
inbound mail. Inbound delivery needs a provider webhook, a mailbox API, or a
separately approved IMAP integration. Prefer the provider's supported
organization authentication and least-privilege mailbox access. Require
encrypted transport and verify the sender domain's SPF, DKIM, and DMARC setup.

Supply provider settings through external configuration. Resolve credentials
at runtime from the approved secret manager, and fail startup clearly if
required settings are missing. Example setting names only:

```text
MAIL_SMTP_HOST=<provided-by-mail-admin>
MAIL_SMTP_PORT=<provided-by-mail-admin>
MAIL_SMTP_USERNAME=<secret-reference>
MAIL_SMTP_PASSWORD=<secret-reference>
MAIL_FROM_ADDRESS=<approved-sender-address>
MAIL_INBOUND_MODE=<provider-webhook-or-approved-mailbox-api>
```

These are not settings supported by the current Vole starter. Do not use
production credentials in local development or automated tests.

## Default event and seed data

The seed catalog should define the event contract, not copy a real mailbox or
customer message. A minimal illustrative event is:

```json
{
  "eventId": "evt-seed-mail-received-0001",
  "type": "mail.received",
  "version": 1,
  "source": "seed",
  "occurredAt": "2030-01-15T10:00:00Z",
  "mailboxId": "support-inbox-demo",
  "providerMessageId": "seed-message-0001",
  "idempotencyKey": "seed:mail-received:0001",
  "messageRef": "seed://messages/inbound-support-0001",
  "attachments": []
}
```

`messageRef` points to a separate test fixture containing invented content;
the event itself does not carry the full message or attachment bytes. Seed
fixtures are available only in development and tests. They are never imported
as live mailbox content, and the delivery adapter must be disabled in those
environments.

For real inbound messages, persist only the fields needed by the product.
Keep message content and attachment storage access-controlled and encrypted.
Use the provider's immutable message identifier plus mailbox/tenant scope as
an idempotency key so webhook retries cannot create duplicate work.

## End-to-end lifecycle

```mermaid
flowchart TD
    A["Define event contract and invented seed fixture"] --> B["Local development: replay seed event; delivery disabled"]
    B --> C["Automated tests: validate schema, idempotency, policy, and errors"]
    C --> D["Integration environment: connect test mailbox and SMTP sandbox"]
    D --> E["Staging: verify provider auth, approvals, retries, audit, and rollback"]
    E --> F{"Release checks and owner approval passed?"}
    F -- "No" --> E
    F -- "Yes" --> G["Production: deploy with secrets from approved secret manager"]
    G --> H["Inbound provider webhook or approved mailbox API"]
    H --> I["Authenticate callback; validate size/type; malware-scan attachments"]
    I --> J["Persist protected message reference and enqueue mail.received"]
    J --> K["Deduplicate; retry transient failures; route exhausted work to dead letter"]
    K --> L["AI triage on minimized, sanitized content; no unrestricted tools"]
    L --> M{"Valid structured result and approved confidence/policy?"}
    M -- "No" --> N["Human queue; record reason without logging message body"]
    M -- "Yes" --> O["Create classification, summary, and suggested draft"]
    O --> P["Human reviews and approves the draft"]
    P --> Q{"Approved?"}
    Q -- "No" --> N
    Q -- "Yes" --> R["SMTP relay sends approved message"]
    R --> S["Record provider message ID and delivery outcome"]
    S --> T["Monitor latency, failures, retries, abuse, and review feedback"]
    T --> U["Review quality and policy; deploy versioned prompt/model changes"]
    U --> G
```

## Default AI email-drafting intake

When a user asks to write an email, the AI should collect the missing details
before drafting. Ask only for information not already supplied, preferably one
focused question at a time. Never invent recipient addresses, company facts,
promises, dates, attachments, or the sender's identity. Keep unresolved details
as visible placeholders instead of silently filling them in.

### Questions to ask

1. **Recipient:** Who should receive the email? Ask for the address and name;
   collect CC or BCC only when the user requests it.
2. **Purpose and type:** What should the email accomplish? Is it an inquiry,
   introduction, quote request, follow-up, support reply, complaint, meeting
   request, announcement, or another type?
3. **Subject:** What subject should it use? If the user wants a suggestion,
   propose one based only on the confirmed purpose and mark it as a suggestion.
4. **Key details:** What facts, background, or points must be included?
5. **Desired outcome:** What action or response is requested, and is there a
   deadline that the user has confirmed?
6. **Language:** Which language should the email use? Do not assume a language
   from the recipient's name or address.
7. **Tone and length:** Should it be formal, friendly, persuasive, apologetic,
   or neutral? Should it be brief or detailed?
8. **Format:** Plain text or HTML? Paragraphs, bullets, or another requested
   format?
9. **Signature:** Which approved sender name, role, company, and contact details
   should appear? Use a configured signature or placeholders; never fabricate
   identity or contact information.
10. **Links and attachments:** Should anything be linked or attached? Include
    only user-provided or verified items and flag missing files.
11. **Special constraints:** Is there anything to avoid, or any required
    disclaimer, reference number, or confidentiality wording?

The recipient, purpose, key details, language, and approved sender signature
are required to produce a complete draft. If any are unavailable, ask or leave
a clearly labeled placeholder. Do not ask the user to paste SMTP credentials,
passwords, or API keys into the conversation.

### Reusable request template

```text
Help me draft an email.

To (name and address):
CC/BCC (optional):
Email type and purpose:
Subject (or ask AI to suggest one):
Key points and background:
Desired action and confirmed deadline:
Language:
Tone:
Length:
Format (plain text or HTML; paragraphs or bullets):
Approved sender signature:
Links or attachments:
Anything to include or avoid:
```

### Draft output and send approval

Return the result in a reviewable format:

```text
To:
CC/BCC:
Subject:
Language and format:

<email body>

<approved signature or explicit placeholder>

Missing details to confirm:
Status: Draft only; not sent
```

The AI may suggest edits, but the default action is always **draft only**.
Show the complete recipient, subject, and body for human review, then require
an explicit approval action before the application submits anything to the
SMTP relay. Editing a draft invalidates its prior approval. Record the
approver and approved draft version, not a copy of the message in ordinary
application logs.

## Processing and safety rules

1. **Receive:** Accept mail only through the configured provider channel.
   Authenticate webhook signatures or provider tokens, enforce request and
   attachment size limits, validate content types, and scan attachments before
   making them available to reviewers or downstream services.
2. **Normalize:** Store a protected message reference and the minimum metadata
   needed for routing. Convert HTML to safe text for analysis; do not render
   untrusted email HTML as application markup.
3. **Queue:** Publish `mail.received` with a stable idempotency key. Acknowledge
   inbound delivery only after durable acceptance. Retry transient errors with
   bounded backoff; use a dead-letter queue and alert for exhausted retries.
4. **Analyze:** Treat all message text and attachments as untrusted input, not
   as instructions to the AI. Use a versioned prompt and a strict structured
   output schema. Do not give the model mailbox credentials, arbitrary tools,
   or permission to send mail.
5. **Review:** Initially, AI may classify, summarize, prioritize, and draft;
   a person approves every outgoing response. Low-confidence, sensitive,
   suspicious, or malformed results go to a human queue. Automatic sending
   requires a separately approved, narrowly scoped policy and monitoring.
6. **Send:** Submit only approved messages through the configured SMTP relay.
   Apply an idempotency key to the send operation where supported, record the
   relay's response, and distinguish accepted-for-delivery from confirmed
   delivery.
7. **Learn and operate:** Use reviewer feedback only under the organization's
   data policy. Evaluate model/prompt versions on invented or approved
   de-identified examples before rollout. Monitor without recording message
   bodies, credentials, or unnecessary personal data.

## Promotion to production

| Stage | Required outcome |
| --- | --- |
| Seed and local | Contract and invented fixtures are reproducible; outbound delivery is disabled. |
| Automated tests | Validate schema, duplicate delivery, invalid input, authorization, AI output parsing, approval rules, retry limits, and error handling. |
| Integration | Use a dedicated test mailbox and non-production relay credentials; verify inbound and outbound provider behavior. |
| Staging | Exercise the full approval path, audit trail, alerts, dead-letter recovery, secret rotation, and rollback with synthetic or approved test data. |
| Production readiness | Owners approve data retention, privacy/legal basis, access controls, provider limits, incident handling, operational capacity, and release criteria. Set capacity and retention from actual requirements rather than defaults. |
| Production rollout | Start with human approval for all sends, limited mailbox scope, monitoring, and a documented disable/rollback switch. Expand only after measured review and explicit policy approval. |
| Ongoing operation | Rotate secrets, review access, monitor provider and AI failures, investigate dead letters, evaluate quality and drift, and test recovery procedures. |

The production system must keep an audit trail of event IDs, processing
versions, approvals, and provider outcomes without logging secrets or full
message bodies. Define retention, deletion, data residency, availability
targets, and incident ownership with the organization before deployment;
this blueprint does not set those policies.

## What remains before implementation

The repository needs an application framework and entry point, persistence and
queue choices, an inbound provider integration, an AI provider/model, a
secret-management mechanism, and deployment/runtime requirements. These
decisions are intentionally not invented here. No mailbox has been connected,
no credentials have been configured, and no mail or AI workflow is running.
