import { getMedia, getMediaBlobUrl } from "../services/api.js";
import { createMediaItem, showThumb, showLoading, showVideo } from "./MediaItem.js";

export async function initGift() {
  const stage = document.getElementById("stage");
  const folder = document.getElementById("folder");
  const folderBack = document.getElementById("folder-back");
  const folderFront = document.getElementById("folder-front");
  const closeBtn = document.getElementById("viewer-close");
  const message = document.getElementById("gift-message");
  const entries = new Map(); // elemen -> { el, media, url, prev }
  const items = [];
  let isOpen = false;
  let current = null; // item yang sedang dilihat
  let downloading = false;

  if (typeof gsap === "undefined") {
    message.textContent = "File animasi (GSAP) belum terpasang di src/vendor.";
    return;
  }

  const hint = () =>
    isOpen ? "Sentuh folder lagi untuk menutupnya." : "Sentuh folder untuk membukanya.";

  message.textContent = "Memuat hadiah...";

  let list;
  try {
    list = await getMedia();
    if (!Array.isArray(list)) throw new Error("server");
  } catch (err) {
    if (err.message === "unauthorized") {
      location.reload();
      return;
    }
    message.textContent = "Hadiah gagal dimuat. Muat ulang halaman lalu coba lagi.";
    return;
  }
  if (list.length === 0) {
    message.textContent = "Belum ada hadiah di sini.";
    return;
  }

  const built = await Promise.all(
    list.map(async (media) => {
      let url = null;
      if (media.type === "image") {
        try {
          url = await getMediaBlobUrl(media.id);
        } catch {
          // gagal: tampil sebagai kotak pengganti, dicoba lagi saat dibuka
        }
      }
      return { media, url, el: createMediaItem(media, url) };
    })
  );
  built.forEach((entry) => {
    stage.appendChild(entry.el);
    items.push(entry.el);
    entries.set(entry.el, entry);
  });

  gsap.set(folderFront, { transformOrigin: "50% 100%", transformPerspective: 600 });

  function measure() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const padX = 12, padTop = 16, padBottom = 64; // bawah disisakan untuk teks petunjuk
    const areaW = vw - padX * 2;
    const areaH = vh - padTop - padBottom;

    // pilih jumlah kolom/baris yang membuat kotak tiap item paling besar
    let best = { cols: 1, rows: items.length, side: -1 };
    for (let cols = 1; cols <= items.length; cols++) {
      const rows = Math.ceil(items.length / cols);
      const side = Math.min(areaW / cols, areaH / rows);
      if (side > best.side) best = { cols, rows, side };
    }
    const size = Math.max(50, Math.min(160, Math.floor(best.side * 0.8)));
    const r = folderBack.getBoundingClientRect();
    return {
      vw, vh, size, padX, padTop, areaW, areaH,
      cols: best.cols, rows: best.rows,
      homeX: r.left + r.width / 2 - size / 2,
      homeY: r.top + r.height / 2 - size / 2 + 12,
    };
  }

  function openTargets(m) {
    const cellW = m.areaW / m.cols;
    const cellH = m.areaH / m.rows;
    const inset = Math.ceil(m.size * 0.08); // ruang untuk rotasi
    const cells = [];
    for (let r = 0; r < m.rows; r++) {
      for (let c = 0; c < m.cols; c++) cells.push({ c, r });
    }
    for (let i = cells.length - 1; i > 0; i--) { // acak urutan kotak
      const j = Math.floor(Math.random() * (i + 1));
      [ cells[ i ], cells[ j ] ] = [ cells[ j ], cells[ i ] ];
    }
    const rand = gsap.utils.random;
    return items.map((_, i) => {
      const cell = cells[ i ] || cells[ i % cells.length ]; // jaga-jaga, tidak boleh kosong
      const loX = m.padX + cell.c * cellW + inset;
      const hiX = m.padX + (cell.c + 1) * cellW - m.size - inset;
      const loY = m.padTop + cell.r * cellH + inset;
      const hiY = m.padTop + (cell.r + 1) * cellH - m.size - inset;
      return {
        x: hiX > loX ? rand(loX, hiX) : (loX + hiX) / 2,
        y: hiY > loY ? rand(loY, hiY) : (loY + hiY) / 2,
        rotation: rand(-10, 10),
      };
    });
  }

  function animateFolder() {
    gsap.to(folderFront, {
      rotationX: isOpen ? -70 : 0, // kalau miringnya terbalik, ganti jadi 70
      opacity: isOpen ? 0.45 : 1,
      duration: 0.45,
      delay: isOpen ? 0 : 0.35,
      ease: "power2.inOut",
      overwrite: "auto",
    });
  }

  function apply(animate, delay = 0) {
    const m = measure();
    items.forEach((el) => {
      el.style.width = `${m.size}px`;
      el.style.height = `${m.size}px`;
    });
    const rand = gsap.utils.random;
    const targets = isOpen ? openTargets(m) : null;
    const vars = isOpen
      ? {
        x: (i) => targets[ i ].x, y: (i) => targets[ i ].y,
        rotation: (i) => targets[ i ].rotation, scale: 1, opacity: 1
      }
      : {
        x: () => m.homeX + rand(-12, 12), y: () => m.homeY + rand(-8, 8),
        rotation: () => rand(-10, 10), scale: 0.35, opacity: 0.85
      };
    if (!animate) {
      gsap.set(items, vars);
      return;
    }
    gsap.to(items, {
      ...vars,
      duration: isOpen ? 0.7 : 0.5,
      ease: isOpen ? "back.out(1.4)" : "power2.inOut",
      stagger: 0.04,
      delay,
      overwrite: "auto",
    });
  }

  async function loadViewer(entry) {
    const { el, media } = entry;
    if (media.type === "video" || !entry.url) showLoading(el);
    if (!entry.url) {
      try {
        entry.url = await getMediaBlobUrl(media.id);
      } catch (err) {
        if (err.message === "unauthorized") {
          location.reload();
          return;
        }
        showThumb(el, media, null);
        if (current === entry) message.textContent = "Gagal memuat. Tutup lalu coba lagi.";
        return;
      }
    }
    if (current !== entry) {
      showThumb(el, media, entry.url);
      return;
    }
    if (media.type === "video") showVideo(el, entry.url);
    else showThumb(el, media, entry.url);
    el.querySelector(".item-download").hidden = false;
  }

  function openItem(entry) {
    if (current || !isOpen) return;
    current = entry;
    const m = measure();
    const el = entry.el;
    entry.prev = {
      x: gsap.getProperty(el, "x"),
      y: gsap.getProperty(el, "y"),
      rotation: gsap.getProperty(el, "rotation"),
    };
    const w = Math.min(m.vw - 32, 560);
    const h = Math.min(Math.round(m.vh * 0.68), 640);

    stage.style.zIndex = "6";
    folder.style.pointerEvents = "none";
    closeBtn.hidden = false;
    message.textContent = "";
    el.style.zIndex = "10";
    el.classList.add("is-viewing");

    gsap.to(items.filter((i) => i !== el), { opacity: 0.15, duration: 0.3, overwrite: "auto" });
    gsap.to(el, {
      x: (m.vw - w) / 2, y: (m.vh - h) / 2, width: w, height: h,
      rotation: 0, scale: 1, opacity: 1,
      duration: 0.45, ease: "power3.out", overwrite: "auto",
    });
    loadViewer(entry);
  }

  function closeItem() {
    if (!current) return;
    const entry = current;
    current = null;
    const el = entry.el;
    const size = measure().size;

    el.classList.remove("is-viewing");
    el.querySelector(".item-download").hidden = true;
    const video = el.querySelector("video");
    if (video) video.pause();
    if (entry.media.type === "video") showThumb(el, entry.media, null);

    closeBtn.hidden = true;
    folder.style.pointerEvents = "";
    stage.style.zIndex = "";
    message.textContent = hint();

    gsap.to(items.filter((i) => i !== el), { opacity: 1, duration: 0.3, overwrite: "auto" });
    gsap.to(el, {
      x: entry.prev.x, y: entry.prev.y, rotation: entry.prev.rotation,
      width: size, height: size,
      duration: 0.4, ease: "power2.inOut", overwrite: "auto",
      onComplete: () => { el.style.zIndex = ""; },
    });
  }

  function startDownload(entry) {
    if (downloading || !entry.url) return;
    downloading = true;
    const a = document.createElement("a");
    a.href = entry.url;
    a.download = entry.media.name || "hadiah";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { downloading = false; }, 1500);
  }

  apply(false);
  folder.disabled = false;
  message.textContent = hint();

  folder.addEventListener("click", (event) => {
    if (current) return;
    if (isOpen) {
      const hit = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((node) => entries.has(node));
      if (hit) {
        openItem(entries.get(hit));
        return;
      }
    }
    isOpen = !isOpen;
    folder.setAttribute("aria-expanded", String(isOpen));
    message.textContent = hint();
    animateFolder();
    apply(true, isOpen ? 0.3 : 0);
  });

  stage.addEventListener("click", (event) => {
    const el = event.target.closest(".item");
    const entry = el && entries.get(el);
    if (!entry) return;
    if (event.target.closest(".item-download")) {
      startDownload(entry);
      return;
    }
    openItem(entry);
  });

  closeBtn.addEventListener("click", closeItem);

  let lastWidth = document.documentElement.clientWidth;
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = document.documentElement.clientWidth;
      if (w === lastWidth) return;
      lastWidth = w;
      if (current) closeItem();
      apply(true);
    }, 250);
  });
}