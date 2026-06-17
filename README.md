# Commerce Claw

Commerce Claw is a claw-style ecommerce RPA agent. It is designed to run beside a merchant, observe authorized merchant backends, normalize commerce data, build long-term memory, and execute approved operating actions.

English is the primary project language. Chinese is supported for merchant-facing copy and local market documentation.

- English: this README
- 中文: [README.zh-CN.md](./README.zh-CN.md)

The first useful loop is:

1. Observe merchant backend data.
2. Store normalized orders, customers, products, campaigns, and coupons.
3. Run operating agents such as repurchase prediction.
4. Propose or execute approved actions.
5. Review outcomes and evolve policies.

## Product Shape

- Local-first desktop app or browser extension plus local companion.
- Merchant supplies their own model API key.
- Platform adapters read logged-in merchant backends.
- Sensitive data is stored locally by default.
- Actions require merchant authorization until trust is earned.

## Current Prototype

This scaffold contains the runtime boundary, memory model, adapter contract, repurchase agent, action policy, Hermes-style evolution loop, and vertical self-purification report.

```bash
npm install
npm run typecheck
npm run demo
```

## OpenClaw-Like Runtime

Commerce Claw now includes the first install/control chain:

```text
CLI
  -> Local Gateway
  -> Chrome Extension
  -> Merchant Backend
```

Use the CLI to initialize local config, configure the model provider, locate the extension, and start the gateway.

```bash
npm run claw -- init
npm run claw -- config model --provider openai --model gpt-4.1 --api-key-env OPENAI_API_KEY
npm run gateway
npm run claw -- browser install
```

See [Install And Run](./docs/INSTALL.md) for the full flow.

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

## Interactive Preview

Open `preview.html` to see the product flow:

- First-login platform discovery.
- Merchant backend page mapping.
- Element and modal memory.
- Executable operation manual generation.
- Natural-language task planning.
- Hermes-style policy evolution.

The preview defaults to English and includes an EN/中文 language switch.
