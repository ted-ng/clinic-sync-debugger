import type { Incident } from "../domain/types";

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  if (!response.ok) throw new Error(((await response.json()) as { message?: string }).message ?? "Request failed");
  return response.json() as Promise<T>;
};

export const api = {
  incidents: () => request<Incident[]>("/api/incidents"),
  reset: () => request<{ status: string }>("/api/reset", { method: "POST", body: "{}" })
};
