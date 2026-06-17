# Install And Run

Commerce Claw follows an OpenClaw-like local control pattern:

```text
CLI / Desktop
  -> Local Gateway
  -> Chrome Extension
  -> Merchant Backend Pages
```

The agent plans through the gateway. The extension executes browser actions only after the gateway policy allows them.

## 1. Install Dependencies

```bash
npm install
```

## 2. Initialize Local Config

```bash
npm run claw -- init
```

The config is written to `~/.commerce-claw/config.json`.

## 3. Configure Model Provider

```bash
npm run claw -- config model \
  --provider openai \
  --model gpt-4.1 \
  --api-key-env OPENAI_API_KEY
```

Commerce Claw stores the environment variable name, not the API key itself.

## 4. Start The Gateway

```bash
npm run gateway
```

Default gateway:

```text
http://127.0.0.1:8731
```

## 5. Install The Chrome Extension

```bash
npm run claw -- browser install
```

Then:

1. Open `chrome://extensions/`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select the `commerce-claw/extension` folder
5. Paste the gateway token from `~/.commerce-claw/config.json` into the extension popup

## 6. Use It

1. Open a merchant backend such as Shopify Admin.
2. Commerce Claw Extension observes visible pages and sends page maps to the gateway.
3. The gateway stores backend maps and mediates commands.
4. The agent can plan operations from natural language intents.

Example planning request:

```bash
curl -X POST http://127.0.0.1:8731/v1/agent/plan \
  -H "content-type: application/json" \
  -H "x-commerce-claw-token: YOUR_TOKEN" \
  -d '{"intent":"Find customers likely to repurchase cleanser and create coupon drafts."}'
```

## Safety Model

- Read-only observation can run automatically.
- Low-risk navigation can run automatically after trust is established.
- Medium-risk actions require approval by default.
- High-risk actions are refused by the extension unless explicitly upgraded later.
