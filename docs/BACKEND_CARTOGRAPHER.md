# Backend Cartographer

Backend Cartographer is the learning layer that turns an unknown merchant backend into an executable operating manual.

## Goal

When a merchant first opens their ecommerce admin, Commerce Claw should learn:

- Which platform or custom backend is being used.
- Which pages exist.
- Which navigation items lead to which business modules.
- Which buttons mutate business state.
- Which tables contain orders, customers, products, discounts, or ads.
- Which modals and drawers contain filters, forms, and confirmations.
- Which actions are safe, approval-gated, or forbidden.

## Inputs

The Chrome extension observes:

- Current URL and title.
- Visible interactive DOM elements.
- ARIA labels, roles, text, placeholders, titles, and hrefs.
- Table headers and row counts.
- Platform hints from hostname and page structure.
- Modal and drawer surfaces when visible.

The extension sends this as a `BackendPageMap` to the local gateway.

## Page Map

Each page map contains:

```ts
{
  sessionId: string;
  merchantId: string;
  platformHint: string;
  url: string;
  title: string;
  observedAt: string;
  elements: BackendElement[];
  tables: BackendTable[];
}
```

## Element Semantics

Each element is classified with:

- `kind`: navigation, button, link, input, table, modal, drawer, unknown.
- `label`: visible or accessible name.
- `selector`: best-known selector for future execution.
- `risk`: read, low, medium, high.
- `inferredAction`: export data, open filters, manage discounts, manage orders, manage customers, unknown.

## Risk Model

| Risk | Examples | Default Behavior |
| --- | --- | --- |
| read | Reading tables, current page content | Automatic |
| low | Opening filters, navigation, search | Automatic after planning |
| medium | Export, create coupon draft, save form | Approval required |
| high | Send messages, pause ads, delete, refund, publish | Refused unless explicitly upgraded |

## Learning Loop

1. Observe current page.
2. Extract page map.
3. Store page map in the gateway.
4. Merge repeated observations into a merchant-specific backend graph.
5. Generate operation recipes from repeated page patterns.
6. Use failed actions to invalidate old selectors or paths.
7. Re-scan changed areas and version the manual.

## Capture Methodology

Commerce Claw should never treat browser automation as a single selector lookup. The cartographer follows a five-step method:

## 1. Observe

Collect a broad but bounded page map:

- URL, title, platform hint, and page signature.
- Visible interactive elements only.
- Accessible labels before raw text.
- Table headers and row counts.
- Form fields and modal/drawer actions.
- Context around each element, such as nearest heading and form label.

Observation must avoid sensitive values. Password fields and hidden fields should not be read.

## 2. Classify

Each element receives:

- semantic kind
- inferred business action
- risk level
- selector candidates
- confidence score
- surrounding context

Low-confidence elements are allowed in memory, but should not be used for autonomous execution.

## 3. Confirm

Before planning an action, the gateway should choose targets by scoring:

- action match
- label match
- selector quality
- context match
- element confidence
- risk ceiling

If no candidate clears the threshold, the agent should read more context or ask for help instead of guessing.

## 4. Execute

The extension executes only `read` and `low` risk commands by default.

Medium and high-risk actions stay in the gateway's approval queue. The extension has a second safety gate and refuses non-low-risk commands even if the gateway sends one by mistake.

## 5. Reflect

Each failed command should update the operating manual:

- selector missing -> mark selector stale
- element hidden -> mark page state incomplete
- disabled target -> add prerequisite
- wrong page -> update navigation recipe
- repeated unknown labels -> request merchant naming feedback

This is the RPA equivalent of Hermes-style self-improvement: update policy and manuals before attempting stronger autonomy.

## Common Failure Modes

| Failure | Cause | Safer Response |
| --- | --- | --- |
| Same label appears multiple times | Table row actions or duplicated toolbar buttons | Use context and nearest heading; avoid positional clicks |
| Button text changes after locale switch | Merchant backend language changes | Use ARIA/test ids and action context |
| Drawer not open | Required precondition missing | Queue a low-risk open-filter/open-drawer command first |
| Export detected as low-risk | Weak risk classifier | Treat data transmission/export as medium by default |
| Page re-render invalidates selector | SPA framework re-render | Use multiple selector candidates and re-observe after failure |
| Hidden modal button selected | Broad DOM query | Only visible elements are valid execution targets |

## Future Work

- Add visual screenshots as evidence.
- Add network request observation when explicitly allowed.
- Add per-platform adapter overrides for Shopify, Youzan, WooCommerce, and Shopline.
- Persist backend maps in SQLite.
- Add manual review UI for naming unknown buttons and pages.
