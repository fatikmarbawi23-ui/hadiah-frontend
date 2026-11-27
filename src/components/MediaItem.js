const bodyOf = (el) => el.querySelector(".item-body");

export function createMediaItem(media, imageUrl) {
  const el = document.createElement("div");
  el.className = "item";
  el.dataset.id = String(media.id);

  const body = document.createElement("div");
  body.className = "item-body";
  el.appendChild(body);

  const download = document.createElement("button");
  download.type = "button";
  download.className = "item-download";
  download.setAttribute("aria-label", "Unduh");
  download.appendChild(createDownloadIcon());
  download.hidden = true;
  el.appendChild(download);

  showThumb(el, media, imageUrl);
  return el;
}

export function showThumb(el, media, imageUrl) {
  const body = bodyOf(el);
  body.textContent = "";
  body.classList.remove("item-tile");
  if (media.type === "image" && imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "Foto";
    img.draggable = false;
    body.appendChild(img);
  } else {
    body.classList.add("item-tile");
    body.textContent = media.type === "video" ? "▶ Video" : "Foto tidak termuat";
  }
}

const SVG_NS = "http://www.w3.org/2000/svg";

function createDownloadIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M12 4v11 M7 10l5 5 5-5 M5 20h14");
  svg.appendChild(path);
  return svg;
}

export function showLoading(el) {
  const body = bodyOf(el);
  body.textContent = "Memuat...";
  body.classList.add("item-tile");
}

export function showVideo(el, videoUrl) {
  const body = bodyOf(el);
  body.textContent = "";
  body.classList.remove("item-tile");
  const video = document.createElement("video");
  video.src = videoUrl;
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  body.appendChild(video);
}