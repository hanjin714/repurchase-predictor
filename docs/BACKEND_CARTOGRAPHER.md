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

## Future Work

- Add visual screenshots as evidence.
- Add network request observation when explicitly allowed.
- Add per-platform adapter overrides for Shopify, Youzan, WooCommerce, and Shopline.
- Persist backend maps in SQLite.
- Add manual review UI for naming unknown buttons and pages.
