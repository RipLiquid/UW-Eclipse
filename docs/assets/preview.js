"use strict";

const preview = document.getElementById("course-preview");
const caption = document.getElementById("palette-caption");
const buttons = document.querySelectorAll("[data-palette]");
const palettes = {
  github: { description: "Cool charcoal and blue", name: "GitHub Dark" },
  oled: { description: "True-black page background", name: "OLED Dark" },
  nord: { description: "Arctic blue-grey", name: "Nord" },
  dracula: { description: "Violet on charcoal", name: "Dracula" },
  midnight: { description: "Deep navy blue", name: "Midnight" }
};

for (const button of buttons) {
  button.addEventListener("click", () => {
    const selected = palettes[button.dataset.palette];
    preview.src = button.dataset.previewSrc;
    preview.alt = "MATH 137 demonstration course showing the " + selected.name + " palette in UW Eclipse";
    caption.textContent = selected.description;
    for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
  });
}
