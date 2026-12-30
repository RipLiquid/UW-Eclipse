"use strict";

const preview = document.getElementById("course-preview");
const caption = document.getElementById("palette-caption");
const activePalette = document.getElementById("active-palette");
const slider = document.getElementById("palette-slider");
const buttons = [...document.querySelectorAll("[data-palette]")];
const palettes = {
  github: { description: "Cool charcoal and blue", name: "GitHub Dark", color: "#58a6ff" },
  oled: { description: "True-black page background", name: "OLED Dark", color: "#9aa2ab" },
  nord: { description: "Arctic blue-grey", name: "Nord", color: "#88c0d0" },
  dracula: { description: "Violet on charcoal", name: "Dracula", color: "#bd93f9" },
  midnight: { description: "Deep navy blue", name: "Midnight", color: "#79b8ff" }
};

function showPalette(index) {
  const button = buttons[index];
  const selected = palettes[button.dataset.palette];
  slider.value = String(index);
  slider.setAttribute("aria-valuetext", selected.name);
  slider.style.setProperty("--slider-accent", selected.color);
  preview.src = button.dataset.previewSrc;
  preview.alt = "MATH 137 demonstration course showing the " + selected.name + " palette in UW Eclipse";
  caption.textContent = selected.description;
  activePalette.textContent = selected.name;
  activePalette.style.setProperty("--slider-accent", selected.color);
  for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
}

slider.addEventListener("input", () => showPalette(slider.valueAsNumber));
buttons.forEach((button, index) => button.addEventListener("click", () => showPalette(index)));
// Cache the small screenshot set after the first preview has loaded, avoiding a blank or slow scrub.
function preloadPreviews() {
  for (const button of buttons.slice(1)) new Image().src = button.dataset.previewSrc;
}
if (preview.complete) preloadPreviews();
else preview.addEventListener("load", preloadPreviews, { once: true });
