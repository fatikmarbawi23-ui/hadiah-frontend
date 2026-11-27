import { login } from "../services/api.js";

const MESSAGES = {
  empty: "Password-nya belum diisi.",
  wrong: "Passwordnya salah, coba lagi ya.",
  limited: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  timeout: "Server terlalu lama menjawab. Coba lagi sebentar lagi.",
  network: "Belum bisa terhubung. Cek internet, lalu coba lagi sebentar lagi.",
  server: "Server sedang bermasalah. Coba lagi nanti.",
};

export function initPasswordGate({ onSuccess }) {
  const form = document.getElementById("gate-form");
  const input = document.getElementById("password");
  const button = document.getElementById("gate-button");
  const message = document.getElementById("gate-message");
  let busy = false;

  function show(text, type) {
    message.textContent = text;
    message.className = type ? `is-${type}` : "";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;

    const password = input.value.trim();
    if (password === "") {
      show(MESSAGES.empty, "error");
      input.focus();
      return;
    }

    busy = true;
    button.disabled = true;
    button.textContent = "Memeriksa...";
    show("", null);
    const wakeTimer = setTimeout(
      () => show("Tunggu sebentar ya", "info"), 4000);

    const result = await login(password);

    clearTimeout(wakeTimer);
    busy = false;
    button.disabled = false;
    button.textContent = "Buka";

    if (result.ok) {
      input.value = "";
      show("", null);
      onSuccess();
      return;
    }
    show(MESSAGES[ result.reason ] || MESSAGES.server, "error");
    if (result.reason === "wrong") input.select();
  });
}