const gatewayUrl = document.querySelector("#gateway-url");
const gatewayToken = document.querySelector("#gateway-token");
const status = document.querySelector("#status");
const save = document.querySelector("#save");

chrome.runtime.sendMessage({ type: "commerce-claw:get-config" }, async (config) => {
  gatewayUrl.value = config.gatewayUrl || "http://127.0.0.1:8731";
  gatewayToken.value = config.gatewayToken || "";
  await checkGateway();
});

save.addEventListener("click", () => {
  chrome.runtime.sendMessage(
    {
      type: "commerce-claw:set-config",
      config: {
        gatewayUrl: gatewayUrl.value,
        gatewayToken: gatewayToken.value
      }
    },
    async () => {
      status.textContent = "Saved";
      await checkGateway();
    }
  );
});

async function checkGateway() {
  try {
    const res = await fetch(`${gatewayUrl.value}/health`);
    status.textContent = res.ok ? "Gateway online" : "Gateway unavailable";
  } catch {
    status.textContent = "Gateway offline";
  }
}
