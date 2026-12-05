export async function accountRequest(
  path: string,
  method = "GET",
  body?: unknown,
  owner?: number
): Promise<unknown> {
  const response = await fetch("/api/" + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "X-Kurs-Client": "web",
      "Content-Type": "application/json",
      ...(owner ? { "X-Kurs-Account": String(owner) } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (owner && response.status === 401) window.dispatchEvent(new Event("kurs-session-expired"));
  if (!response.ok)
    throw new Error((await response.text()).trim() || "Не удалось выполнить запрос");
  return response.json();
}
export function notifyTabs(key: string) {
  try {
    localStorage.setItem(key, crypto.randomUUID());
  } catch {
    /* Server data remains available. */
  }
}
