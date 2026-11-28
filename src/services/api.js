// Ganti dengan alamat backend Render-mu setelah dideploy (tanpa "/" di akhir).
const API_URL = "https://hadiah-worker.fatikmarbawi23.workers.dev";
const TIMEOUT_MS = 90000; // server gratisan bisa butuh waktu untuk bangun

let token = null; // hanya di memori, hilang saat tab ditutup
export const getToken = () => token;

export async function login(password) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}/api/login`, {
      method: "POST",
            headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "1" },
      body: JSON.stringify({ password }),
      signal: controller.signal,
    });
    if (res.status === 401) return { ok: false, reason: "wrong" };
    if (res.status === 429) return { ok: false, reason: "limited" };
    if (!res.ok) return { ok: false, reason: "server" };
    const data = await res.json();
    if (!data.token) return { ok: false, reason: "server" };
    token = data.token;
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err.name === "AbortError" ? "timeout" : "network" };
  } finally {
    clearTimeout(timer);
  }
}

async function authedGet(path, readBody) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, {
            headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "1" },
      signal: controller.signal,
    });
    if (res.status === 401) throw new Error("unauthorized");
    if (!res.ok) throw new Error("server");
    return await readBody(res);
  } finally {
    clearTimeout(timer);
  }
}

export const getMedia = () => authedGet("/api/media", (res) => res.json());

export function getMediaBlobUrl(id) {
  if (!Number.isInteger(id) || id < 0) return Promise.reject(new Error("bad_id"));
  return authedGet(`/api/media/${id}`, async (res) => URL.createObjectURL(await res.blob()));
}