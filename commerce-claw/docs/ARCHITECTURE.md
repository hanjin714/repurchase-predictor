# Architecture

Commerce Claw is intentionally split into six layers.

## 0. CLI And Local Gateway

The CLI initializes local configuration, stores model-provider metadata, starts the gateway, and guides extension installation.

The local gateway is the control plane:

- Receives backend page maps from the Chrome extension.
- Stores learned backend structure.
- Mediates browser commands.
- Enforces action policy before the extension acts.
- Exposes state for the desktop app or future UI.

## 1. RPA Runtime

The runtime owns sessions, scheduling, adapter selection, event logging, and action gating. In the future this layer can be backed by a browser extension, Playwright, Chrome DevTools Protocol, or an in-app browser.

## 2. Platform Adapters

Adapters translate merchant backend pages into normalized commerce snapshots.

Each adapter should provide:

- Login/auth state detection.
- Incremental data observation.
- DOM and network extraction where authorized.
- Optional action execution.
- Failure evidence, such as screenshot, selector, and current URL.

## 3. Commerce Memory

Commerce Memory stores normalized facts:

- Customers
- Orders
- Products
- Campaigns
- Coupons
- Agent observations
- Merchant policy

The default product posture is local-first storage. A cloud sync layer can be added later.

## 4. Agent Brain

Agents read memory and propose actions. The first agent is repurchase prediction. Later agents can cover ads, inventory, product pricing, customer service, and churn recovery.

## 5. Evolution Loop

The evolution loop is Hermes-like: it reviews outcomes, updates operating policies, and records why the change happened.

Initial evolution should tune policy, not rewrite code. Code self-modification can come later behind a review gate.
