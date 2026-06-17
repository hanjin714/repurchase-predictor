# Conversation Summary - 2026-06-17

## One-Line Summary

Today we transformed the original repurchase skill package into **Commerce Claw**: a vertical, local-first ecommerce Claw agent that maps merchant backends, stores commerce memory, plans safe operations, and improves itself through a self-purification loop.

## Product Direction

The project moved away from being a single repurchase prediction skill. The new direction is a professional ecommerce agent:

- It runs like an OpenClaw-style local tool.
- It uses a CLI, local gateway, and Chrome extension control chain.
- It observes only authorized merchant backends after the user logs in.
- It maps every page, button, table, modal, drawer, form, and selector it can safely observe.
- It builds an operating manual for each merchant backend.
- It lets the merchant ask for business outcomes in natural language.
- It finds the right page, data, and safe action path.
- It stores merchant-specific memory and improves over time.

The central thesis became:

> Commerce Claw should be narrower than a general Claw and stronger because of that narrowness.

## Main Product Concept

Commerce Claw is designed for:

- ecommerce backends
- independent stores
- Shopify-like admin systems
- Chinese ecommerce merchant workflows
- orders, customers, products, campaigns, coupons, audiences, retention, repurchase, and churn prevention

The desired user experience:

1. The merchant installs the Claw.
2. The merchant configures their own model API key.
3. The merchant signs into their ecommerce backend in Chrome.
4. The browser extension observes the authenticated backend.
5. Commerce Claw maps the backend into a durable operating manual.
6. The merchant asks for an outcome, such as "find likely repurchasers" or "check today's ad anomalies."
7. The agent finds the correct pages, reads the right data, prepares actions, and requests approval when needed.

## Architecture Built

The project now follows this control chain:

```text
CLI
  -> Local Gateway
  -> Chrome Extension
  -> Logged-In Merchant Backend
  -> Commerce Memory
  -> Vertical Agents
  -> Human-Approved Actions
```

Implemented pieces include:

- TypeScript runtime boundary
- commerce data model
- local memory store
- adapter interface
- mock Shopify-style adapter
- repurchase agent
- action policy
- OpenClaw-like CLI
- local gateway
- Chrome extension scaffold
- browser content script cartographer
- interactive preview
- English-first README and Chinese documentation support

## CLI And Gateway

The CLI supports:

```bash
npm run claw -- init
npm run claw -- config model --provider openai --model gpt-4.1 --api-key-env OPENAI_API_KEY
npm run claw -- browser install
npm run claw -- status
```

The local gateway exposes:

- `GET /health`
- `POST /v1/extension/page-map`
- `GET /v1/extension/commands`
- `POST /v1/extension/results`
- `POST /v1/agent/plan`
- `POST /v1/demo/observe`
- `GET /v1/state`

The gateway uses a local token for `/v1/*` routes.

## Browser Extension Direction

The Chrome extension became the eyes and hands of Commerce Claw.

The content script can:

- scan visible elements
- assign Commerce Claw IDs
- capture selector candidates
- infer action intent
- infer business risk
- observe forms and tables
- build page signatures
- report page maps to the gateway
- execute only read and low-risk commands by default

It avoids collecting password and hidden-field values.

## RPA Methodology Improvements

The RPA logic was hardened around reliability and safety:

- selector candidates instead of a single brittle selector
- page signatures to detect backend changes
- confidence scores for elements
- context capture around headings, forms, and sections
- risk labels for read, low, medium, and high-impact actions
- stale selector detection
- manual approval for medium and high-risk actions

The key shift was from "click this selector" to "understand this backend surface and its business consequence."

## OpenClaw And Hermes Reference Analysis

We reviewed and incorporated lessons from:

- OpenClaw: local-first installation, CLI, gateway, onboarding, security checks, and browser-capable control surfaces.
- Hermes Agent: persistent memory, skill creation, skill improvement, scheduled automations, and session search.
- Hermes Agent Self-Evolution: evaluated self-improvement for prompts, skills, tool descriptions, and code.

No reliable separate `hernese` repository was identified. The likely intended reference was Hermes or Hermes Agent Self-Evolution.

The strategic conclusion:

- OpenClaw is useful for the install/control plane.
- Hermes is useful for long-running memory and improvement.
- Commerce Claw should specialize both ideas into ecommerce operations.

## New Vertical Strategy

The single lane is ecommerce operations:

- orders
- customers
- products
- inventory
- discounts
- ads
- audiences
- retention
- repurchase
- churn prevention

The moat is domain specialization:

- generic memory becomes merchant operating memory
- generic browser control becomes backend cartography
- generic skills become KPI-grounded recipes
- generic risk becomes business-impact risk
- generic evolution becomes self-purification

## Self-Purification Loop

We added a first implementation of vertical self-purification in:

```text
src/evolution/self-purification.ts
```

The loop consumes:

- backend page maps
- browser commands
- command results
- outcome metrics
- recipe results

It outputs:

- stale selectors
- risk changes
- recipe promotions
- recipe demotions
- new unknowns
- human review requests

The demo now proves the behavior:

- a low-confidence Export button is flagged for human review
- a failed selector is marked stale
- a low-risk command that opens a confirmation modal is promoted to medium risk
- a strong repurchase recipe is promoted

## Documentation Added

New docs:

- `docs/REFERENCE_ANALYSIS.md`
- `docs/VERTICAL_STRATEGY.md`
- `docs/SELF_PURIFICATION.md`
- `docs/CONVERSATION_SUMMARY_2026-06-17.md`

Existing docs include:

- `docs/ARCHITECTURE.md`
- `docs/BACKEND_CARTOGRAPHER.md`
- `docs/CONTROL_PROTOCOL.md`
- `docs/RPA_METHOD.md`
- `docs/INSTALL.md`
- `docs/MVP.md`
- `docs/I18N.md`

## GitHub Updates

The repository was promoted to Commerce Claw as the default branch project.

Important pushed commits:

- `ae6b14f feat: harden RPA cartography and capture methodology`
- `915c514 feat: add vertical self-purification loop`

The README was later rewritten to be more product-forward and open-source friendly.

## Local Project Move

The project was moved out of temporary storage and into the user's VSCode workspace:

```text
/Users/hanjin/Desktop/悖论AI/北京创业/vscode文件夹/commerce-claw
```

This is now the local working project folder.

## Current Verification

Verified commands:

```bash
npm run typecheck
npm run demo
```

Both passed after adding the self-purification loop.

## Next Best Build Steps

1. Persist merchant memory, page maps, and command results in SQLite.
2. Add real approval records for accepted/rejected actions.
3. Add browser trace replay tests for selector stability.
4. Create the first real platform adapter for Shopify or a generic admin panel.
5. Add a nightly purification command that produces a patch-style report.
6. Add a real model planner behind `/v1/agent/plan`.
7. Turn the preview into a more complete product demo.
