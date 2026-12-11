"use strict";

const evidenceDialog = document.getElementById("evidence-dialog");
if (typeof evidenceDialog.showModal === "function") {
  const image = document.getElementById("enlarged-evidence");
  const caption = document.getElementById("evidence-caption");
  const close = document.getElementById("close-evidence");
  let trigger;
  document.querySelectorAll("[data-evidence]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      trigger = link;
      image.src = link.href;
      image.alt = link.querySelector("img").alt;
      caption.textContent = link.closest("figure").querySelector("figcaption").textContent;
      evidenceDialog.showModal();
      close.focus();
    });
  });
  close.addEventListener("click", () => evidenceDialog.close());
  evidenceDialog.addEventListener("click", event => {
    if (event.target === evidenceDialog) evidenceDialog.close();
  });
  evidenceDialog.addEventListener("close", () => trigger?.focus());
}
