export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    })
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.")
  }
  const data = await response.json().catch(() => ({}))
  if (response.status === 401) {
    throw new Error(data.error || "Your session has ended. Please log in again.")
  }
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.")
  }
  return data as T
}

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
  } catch {
    return "Asia/Kolkata"
  }
}
