const app = document.querySelector(".preview-app");
const stage = document.querySelector("#preview-stage");
const frame = document.querySelector("#device-frame");
const deviceButtons = document.querySelectorAll(".device-button");
const orientation = document.querySelector("#orientation");
const background = document.querySelector("#background");
const zoom = document.querySelector("#zoom");
const zoomOutput = document.querySelector("#zoom-output");
const swatches = document.querySelectorAll(".color-swatch");

function updateFrame() {
  frame.dataset.orientation = orientation.value;

  const zoomValue = Number(zoom.value);
  frame.style.scale = String(zoomValue / 100);
  zoomOutput.value = `${zoomValue}%`;
}

orientation.addEventListener("change", updateFrame);
zoom.addEventListener("input", updateFrame);

deviceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    deviceButtons.forEach((item) => {
      item.classList.remove("is-active");
      item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("is-active");
    button.setAttribute("aria-pressed", "true");
    frame.dataset.device = button.dataset.device;
  });
});

background.addEventListener("input", () => {
  stage.style.setProperty("--preview-background", background.value);
});

swatches.forEach((swatch) => {
  swatch.addEventListener("click", () => {
    app.dataset.theme = swatch.dataset.theme;
  });
});

updateFrame();
