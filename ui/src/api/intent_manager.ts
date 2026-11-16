import axios from "axios";

// Without VITE_INTENT_MANAGER_URL, the UI calls /api/v1 on its own address, which the
// Vite dev server (vite.config.ts) or nginx (Docker image) forwards to the intent manager
const apiUrl = `${import.meta.env.VITE_INTENT_MANAGER_URL ?? ""}/api/v1`;

// Sent only when the intent manager requires an API key
const apiKey = import.meta.env.VITE_INTENT_MANAGER_API_KEY;
const authHeaders: Record<string, string> = apiKey ? { "X-API-Key": apiKey } : {};
const api = axios.create({ baseURL: apiUrl, headers: authHeaders });

export const submitQuery = async (
  text: string,
  conversationId: string,
  setUpdate: (msg: string) => void,
  setFinalMessage: (msg: string) => void,
) => {
  try {
    const response = await fetch(`${apiUrl}/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify({ message: text }),
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...authHeaders,
      },
    });

    // Errors such as a missing API key are returned as JSON instead of an event stream
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setFinalMessage(`Error: ${body?.error?.message ?? response.statusText}`);
      return;
    }

    if (response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      const handleEvent = (event: string) => {
        if (!event.startsWith("data: ")) return;
        try {
          const data = JSON.parse(event.slice("data: ".length));

          if (data.type === "tool_call") {
            setUpdate(data.message);
          } else if (data.type === "response") {
            setFinalMessage(data.reply);
          } else if (data.type === "error") {
            setFinalMessage(`Error: ${data.message}`);
          }
        } catch (e) {
          console.error("Error parsing event", e);
        }
      };

      // A network read can end in the middle of an event (long replies over a real network),
      // so keep the incomplete part until the rest arrives. Events are separated by a blank line.
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        events.forEach(handleEvent);
      }
      handleEvent(buffer.trim());
    }
  } catch (e) {
    console.error(e);
  }
};

export const getIntents = async () => {
  const response = await api.get(`/intents`);
  return response.data;
};

export const getIntent = async (name: string) => {
  const response = await api.get(`/intents/${name}`);
  return response.data;
};

export const getIntentActions = async (name: string) => {
  const response = await api.get(`/intents/${name}/actions`);
  return response.data;
};
