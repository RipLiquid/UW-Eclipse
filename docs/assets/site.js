"use strict";

const preview = document.getElementById("course-preview");
const caption = document.getElementById("palette-caption");
const buttons = document.querySelectorAll("[data-palette]");
const palettes = {
  github: { image: "assets/math137-github.png", description: "Cool charcoal and blue", name: "GitHub Dark" },
  oled: { image: "assets/math137-oled.png", description: "True-black page background", name: "OLED Dark" }
};

for (const button of buttons) {
  button.addEventListener("click", () => {
    const selected = palettes[button.dataset.palette];
    preview.src = selected.image;
    preview.alt = "MATH 137 demonstration course showing the " + selected.name + " palette in UW Eclipse";
    caption.textContent = selected.description;
    for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
  });
}
