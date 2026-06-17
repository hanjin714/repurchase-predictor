# Control Protocol

Commerce Claw separates planning from browser execution.

```text
User intent
  -> Agent planning
  -> Local gateway policy check
  -> Chrome extension command polling
  -> Browser action
  -> Result returned to gateway
  -> Memory and policy update
```

## Components

## CLI

The CLI initializes local config, configures model metadata, starts the gateway, and guides extension installation.

## Local Gateway

The gateway is the control plane. It:

- Receives backend page maps from the extension.
- Stores recent maps and command results.
- Converts user intents into candidate browser commands.
- Sends only approved low-risk commands to the extension.
- Keeps medium and high-risk commands in `awaitingApproval`.

## Chrome Extension

The extension is the browser-side executor. It:

- Observes visible backend pages.
- Sends page maps to the gateway.
- Polls for commands.
- Executes only read or low-risk commands by default.
- Refuses non-low-risk commands unless a later approval channel is added.

## Gateway Endpoints

### `GET /health`

Public health check.

### `POST /v1/extension/page-map`

Receives a `BackendPageMap` from the extension.

Requires:

```http
x-commerce-claw-token: <local-token>
```

### `POST /v1/agent/plan`

Accepts a natural-language intent and returns executable commands plus approval-gated commands.

Example:

```json
{
  "sessionId": "demo-session",
  "intent": "Find customers likely to repurchase cleanser and export an audience"
}
```

Response:

```json
{
  "ok": true,
  "commands": [
    {
      "type": "click",
      "selector": "#filter",
      "risk": "low"
    }
  ],
  "awaitingApproval": [
    {
      "type": "click",
      "selector": "#export",
      "risk": "medium"
    }
  ],
  "requiresApproval": true
}
```

### `GET /v1/extension/commands`

The extension polls this endpoint and receives only executable commands.

### `POST /v1/extension/results`

The extension reports command results.

## Security Rules

- The gateway token is local and stored in `~/.commerce-claw/config.json`.
- Model API keys are not stored directly; the config stores the environment variable name.
- The extension refuses medium/high-risk commands by default.
- Medium/high-risk commands must pass through an approval workflow before future execution.

## Future Work

- Add signed command envelopes.
- Add a desktop approval queue.
- Add persistent audit logs.
- Add per-merchant trust levels.
- Add command replay protection.
