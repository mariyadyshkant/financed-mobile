// Stesso ruolo di frontend/src/lib/api.js nel repo desktop, adattato a
// mobile: qui l'URL del backend non è mai fisso (il desktop lo trova da
// solo su 127.0.0.1, ma il telefono deve parlare con un backend hosted
// scelto dall'utente al primo avvio) e va salvato in modo sicuro insieme
// al token — mai hardcoded nel bundle, stesso principio già applicato a
// Splitwise sul desktop.
import * as SecureStore from "expo-secure-store";

const URL_KEY = "financed_backend_url";
const TOKEN_KEY = "financed_backend_token";

export type Connection = { baseUrl: string; token: string };

export async function getConnection(): Promise<Connection | null> {
  const [baseUrl, token] = await Promise.all([
    SecureStore.getItemAsync(URL_KEY),
    SecureStore.getItemAsync(TOKEN_KEY),
  ]);
  if (!baseUrl || !token) return null;
  return { baseUrl, token };
}

export async function saveConnection(baseUrl: string, token: string): Promise<void> {
  const cleanUrl = baseUrl.trim().replace(/\/+$/, "");
  await Promise.all([
    SecureStore.setItemAsync(URL_KEY, cleanUrl),
    SecureStore.setItemAsync(TOKEN_KEY, token.trim()),
  ]);
}

export async function clearConnection(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(URL_KEY),
    SecureStore.deleteItemAsync(TOKEN_KEY),
  ]);
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const conn = await getConnection();
  if (!conn) throw new ApiError(0, "Nessuna connessione configurata");

  const res = await fetch(`${conn.baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-API-Token": conn.token,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new ApiError(res.status, detail || res.statusText);
  }
  if (res.status === 204) return null as T;
  return res.json();
}

export const api = {
  get: <T,>(path: string) => request<T>(path),
  post: <T,>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
};

// Verifica la raggiungibilità di un URL prima di salvarlo — usata dalla
// schermata Connetti per dare un feedback immediato invece di scoprire
// dopo che l'URL/token sono sbagliati.
export async function testConnection(baseUrl: string, token: string): Promise<boolean> {
  const cleanUrl = baseUrl.trim().replace(/\/+$/, "");
  try {
    const res = await fetch(`${cleanUrl}/api/categories`, {
      headers: { "X-API-Token": token.trim() },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export { ApiError };
