# Commerce Claw

**A vertical Claw agent for ecommerce operators.**

Commerce Claw is a local-first RPA agent that learns authenticated merchant backends, builds an operating map of the store, and prepares safe actions for growth, retention, advertising, coupons, inventory, and repurchase workflows.

It is not trying to become a universal browser assistant. It is designed to become unusually good at one thing:

> Understand this merchant backend better every week, then help the merchant operate it with measurable business judgment.

English is the primary project language. Chinese documentation and merchant-facing copy are supported.

- English: this README
- Chinese: [README.zh-CN.md](./README.zh-CN.md)

## Why This Exists

Most browser agents can click around. Ecommerce teams need more than clicking:

- Which customer segment is ready to repurchase?
- Which coupon should be drafted but not published yet?
- Which ad campaign is wasting spend?
- Which backend page contains the real export button?
- Which button is harmless, and which one can cost money?
- Which workflow worked last week and should become a trusted recipe?

Commerce Claw turns merchant backends into structured operating terrain. It observes pages, records selectors and UI intent, classifies business risk, stores commerce memory, and improves its own manuals through a self-purification loop.

## Product Shape

```text
CLI
  -> Local Gateway
  -> Chrome Extension
  -> Logged-In Merchant Backend
  -> Commerce Memory
  -> Vertical Agents
  -> Human-Approved Actions
```

The merchant installs the agent locally, configures their own model API key, signs into their ecommerce platform in Chrome, and lets Commerce Claw map the backend from inside the authorized browser session.

## Core Capabilities

### Backend Cartography

Commerce Claw maps unknown ecommerce admin panels into an operating manual:

- pages and navigation paths
- buttons, links, forms, modals, drawers, tables
- selector candidates and page signatures
- visible labels and surrounding context
- risk semantics for every action surface
- stale selectors and ambiguous controls

### Commerce Memory

The agent stores domain-specific memory rather than generic preference memory:

- customers, orders, products, campaigns
- purchase cadence and product cycles
- coupon sensitivity and repurchase windows
- ad spend, ROI, and campaign anomalies
- inventory pressure and promotion opportunities
- prior approvals, rejections, failures, and outcomes

### Operating Recipes

Recipes are KPI-grounded workflows, not loose prompts:

- repurchase targeting
- churn rescue
- coupon ROI optimization
- ad anomaly review
- audience export
- slow-moving inventory promotion
- high-LTV customer tagging
- weekly retention reporting

Each recipe can define required pages, data fields, preconditions, risk gates, and success metrics.

### Risk-Aware Action Policy

Actions are classified by business impact:

| Risk | Meaning |
| --- | --- |
| `read` | Inspect or summarize data |
| `low` | Navigate, filter, search, open panels |
| `medium` | Create drafts, export data, save non-public settings |
| `high` | Send messages, pause ads, publish coupons, modify prices, refund, delete |

By default, only read and low-risk browser commands are executable. Medium and high-risk actions are prepared for explicit merchant approval.

### Self-Purification

Commerce Claw should get cleaner with use:

- stale selectors are retired
- low-confidence controls are escalated
- bad recipes lose confidence
- strong recipes are promoted
- risky surfaces are reclassified
- failed actions become repair signals
- merchant corrections become durable operating memory

This is the vertical version of self-evolution: not "change yourself freely," but "improve only after evidence, tests, and review."

## Current Prototype

This repository contains:

- TypeScript runtime boundary
- commerce data model
- memory store
- adapter contract
- mock Shopify-style adapter
- repurchase agent
- action policy
- local gateway
- Chrome extension scaffold
- backend cartographer
- self-purification loop
- interactive preview
- English and Chinese documentation

Run the prototype:

```bash
npm install
npm run typecheck
npm run demo
```

The demo proposes a repurchase coupon draft, keeps medium-risk action behind approval, evolves policy from outcome metrics, and emits a self-purification report for selector/risk/recipe cleanup.

## Local Install Flow

Initialize local config:

```bash
npm run claw -- init
```

Configure the model provider:

```bash
npm run claw -- config model --provider openai --model gpt-4.1 --api-key-env OPENAI_API_KEY
```

Start the local gateway:

```bash
npm run gateway
```

Locate the Chrome extension folder:

```bash
npm run claw -- browser install
```

See [Install And Run](./docs/INSTALL.md) for the full setup.

## Interactive Preview

Open [preview.html](./preview.html) to see the product flow:

- first-login platform discovery
- merchant backend page mapping
- element and modal memory
- executable operating manual generation
- natural-language task planning
- Hermes-style policy evolution

The preview defaults to English and includes an EN/Chinese language switch.

## Architecture Docs

- [Architecture](./docs/ARCHITECTURE.md)
- [Install And Run](./docs/INSTALL.md)
- [Backend Cartographer](./docs/BACKEND_CARTOGRAPHER.md)
- [Control Protocol](./docs/CONTROL_PROTOCOL.md)
- [RPA Methodology](./docs/RPA_METHOD.md)
- [Reference Analysis](./docs/REFERENCE_ANALYSIS.md)
- [Vertical Strategy](./docs/VERTICAL_STRATEGY.md)
- [Self-Purification Loop](./docs/SELF_PURIFICATION.md)
- [MVP Plan](./docs/MVP.md)
- [Internationalization](./docs/I18N.md)

## Design Principle

Commerce Claw should be narrower than a general Claw and stronger because of that narrowness.

The goal is not to automate a browser. The goal is to become the merchant's local operating layer for ecommerce decisions and approved execution.
