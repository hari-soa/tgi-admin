const PING_INTERVAL_IN_MINUTES = 14;
const MILLISECONDS_IN_ONE_MINUTE = 60 * 1000;
const PING_INTERVAL_IN_MILLISECONDS =
  PING_INTERVAL_IN_MINUTES * MILLISECONDS_IN_ONE_MINUTE;
const PING_TIMEOUT_IN_MILLISECONDS = 10 * 1000;

const pingServer = async (serverUrl: string): Promise<void> => {
  try {
    const response = await fetch(serverUrl, {
      signal: AbortSignal.timeout(PING_TIMEOUT_IN_MILLISECONDS),
    });
    console.log(`Keep-alive ping answered with status ${response.status}`);
  } catch (error) {
    console.error("Keep-alive ping failed:", error);
  }
};

export const startKeepAlive = (): void => {
  const serverUrl = process.env.RENDER_EXTERNAL_URL;

  if (!serverUrl) {
    return;
  }

  setInterval(() => {
    void pingServer(serverUrl);
  }, PING_INTERVAL_IN_MILLISECONDS);

  console.log(
    `Keep-alive enabled: pinging ${serverUrl} every ${PING_INTERVAL_IN_MINUTES} minutes`,
  );
};
