const stage = document.querySelector("#preview-stage");
const frame = document.querySelector("#device-frame");
const workspace = document.querySelector(".preview-workspace");
const deviceMenu = document.querySelector("#device-menu");
const devicePicker = document.querySelector("#device-picker");
const deviceName = document.querySelector("#device-name");
const deviceDimensions = document.querySelector("#device-dimensions");
const orientationButtons = document.querySelectorAll(".orientation-button");
const familyButtons = document.querySelectorAll(".family-button");
const background = document.querySelector("#background");
const backgroundHex = document.querySelector("#background-hex");
const backgroundHelp = document.querySelector("#background-help");
const deviceColor = document.querySelector("#device-color");
const deviceCamera = document.querySelector("#device-camera");
const settingsPanel = document.querySelector(".preview-settings");
const fullscreenButton = document.querySelector("#fullscreen-button");

const devices = [
  { id: "iphone-16", group: "Mobile", name: "iPhone 16", portrait: [393, 659], landscape: [734, 343], camera: "dynamic-island" },
  { id: "iphone-16-pro", group: "Mobile", name: "iPhone 16 Pro", portrait: [402, 681], landscape: [756, 352], camera: "dynamic-island" },
  { id: "iphone-16-pro-max", group: "Mobile", name: "iPhone 16 Pro Max", portrait: [440, 763], landscape: [838, 390], camera: "dynamic-island" },
  { id: "iphone-17", group: "Mobile", name: "iPhone 17", portrait: [402, 681], landscape: [756, 352], camera: "dynamic-island" },
  { id: "iphone-17-pro", group: "Mobile", name: "iPhone 17 Pro", portrait: [402, 681], landscape: [756, 352], camera: "dynamic-island" },
  { id: "iphone-17-pro-max", group: "Mobile", name: "iPhone 17 Pro Max", portrait: [440, 763], landscape: [838, 390], camera: "dynamic-island" },
  { id: "galaxy-s24", group: "Mobile", name: "Galaxy S24", portrait: [360, 780], landscape: [780, 360], camera: "punch-hole" },
  { id: "galaxy-a55", group: "Mobile", name: "Galaxy A55", portrait: [480, 1040], landscape: [1040, 480], camera: "punch-hole" },
  { id: "galaxy-z-fold-7", group: "Mobile", name: "Galaxy Z Fold7", portrait: [984, 1016], landscape: [1040, 932], camera: "punch-hole" },
  { id: "galaxy-z-fold-7-cover", group: "Mobile", name: "Galaxy Z Fold7 Cover", portrait: [360, 764], landscape: [788, 308], camera: "punch-hole" },
  { id: "galaxy-z-flip-7", group: "Mobile", name: "Galaxy Z Flip7", portrait: [360, 764], landscape: [788, 308], camera: "punch-hole" },
  { id: "pixel-8", group: "Mobile", name: "Pixel 8", portrait: [412, 839], landscape: [863, 360], camera: "punch-hole" },
  { id: "pixel-8-pro", group: "Mobile", name: "Pixel 8 Pro", portrait: [448, 921], landscape: [945, 396], camera: "punch-hole" },
  { id: "pixel-9", group: "Mobile", name: "Pixel 9", portrait: [360, 732], landscape: [756, 308], camera: "punch-hole" },
  { id: "pixel-9-pro-xl", group: "Mobile", name: "Pixel 9 Pro XL", portrait: [448, 921], landscape: [945, 396], camera: "punch-hole" },
  { id: "pixel-10", group: "Mobile", name: "Pixel 10", portrait: [360, 732], landscape: [756, 308], camera: "punch-hole" },
  { id: "pixel-10-pro", group: "Mobile", name: "Pixel 10 Pro", portrait: [427, 876], landscape: [900, 375], camera: "punch-hole" },
  { id: "pixel-10-pro-xl", group: "Mobile", name: "Pixel 10 Pro XL", portrait: [448, 921], landscape: [945, 396], camera: "punch-hole" },
  { id: "ipad-mini", group: "Tablet", name: "iPad mini 8.3″", portrait: [768, 1024], landscape: [1024, 768], camera: "punch-hole" },
  { id: "ipad-pro-11", group: "Tablet", name: "iPad Pro 11″", portrait: [834, 1194], landscape: [1194, 834], camera: "punch-hole" },
  { id: "galaxy-tab-s9", group: "Tablet", name: "Galaxy Tab S9", portrait: [640, 1024], landscape: [1024, 640], camera: "punch-hole" },
  { id: "macbook-air", group: "Desktop", name: "MacBook Air", portrait: [900, 1440], landscape: [1440, 900], camera: "bezel" },
  { id: "macbook-pro-14", group: "Desktop", name: "MacBook Pro 14″", portrait: [982, 1512], landscape: [1512, 982], camera: "bezel" },
  { id: "macbook-pro-16", group: "Desktop", name: "MacBook Pro 16″", portrait: [1117, 1728], landscape: [1728, 1117], camera: "bezel" },
  { id: "tv", group: "Desktop", name: "TV · 1080p", portrait: [1080, 1920], landscape: [1920, 1080], camera: "none" },
];

let activeDeviceId = frame.dataset.device;

function getDevice() {
  return devices.find((device) => device.id === activeDeviceId) ?? devices[0];
}

function setFamily(family) {
  const isMobile = family === "mobile";
  for (const button of familyButtons) {
    const active = button.dataset.family === family;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }

  for (const group of deviceMenu.querySelectorAll(".device-group")) {
    group.hidden = isMobile
      ? group.dataset.deviceGroup !== "mobile"
      : group.dataset.deviceGroup === "mobile";
  }
}

function setOrientation(orientation) {
  for (const button of orientationButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.orientation === orientation));
  }
}

function renderDeviceMenu() {
  const groups = [...new Set(devices.map((device) => device.group))];
  for (const groupName of groups) {
    const group = document.createElement("section");
    group.className = "device-group";
    group.dataset.deviceGroup = groupName.toLowerCase();

    const heading = document.createElement("h2");
    heading.textContent = groupName;
    group.append(heading);

    for (const device of devices.filter((item) => item.group === groupName)) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "device-option";
      option.dataset.deviceId = device.id;
      option.setAttribute("role", "menuitemradio");

      const name = document.createElement("span");
      name.className = "device-option-name";
      name.textContent = device.name;

      const size = document.createElement("span");
      size.className = "device-option-size";
      size.textContent = `${device.portrait[0]} × ${device.portrait[1]}`;

      option.append(name, size);
      option.addEventListener("click", () => {
        activeDeviceId = device.id;
        setFamily(device.group === "Mobile" ? "mobile" : "large");
        setOrientation(device.group === "Desktop" ? "landscape" : "portrait");
        deviceMenu.hidden = true;
        devicePicker.setAttribute("aria-expanded", "false");
        updatePreview();
      });
      group.append(option);
    }

    deviceMenu.append(group);
  }
  setFamily("mobile");
}

function updatePreview() {
  const device = getDevice();
  const orientation = document.querySelector(".orientation-button[aria-pressed='true']").dataset.orientation;
  const [width, height] = device[orientation];

  frame.dataset.device = device.id;
  frame.dataset.category = device.group.toLowerCase();
  frame.dataset.orientation = orientation;
  frame.dataset.showCamera = "true";
  frame.dataset.frameColor = deviceColor.value;
  frame.style.setProperty("--screen-width", `${width}px`);
  frame.style.setProperty("--screen-height", `${height}px`);

  const frameWidth = width + 24;
  const frameHeight = height + 24;
  const fitWidth = Math.max(0, stage.clientWidth - 64) / frameWidth;
  const fitHeight = Math.max(0, stage.clientHeight - 64) / frameHeight;
  frame.style.scale = String(Math.min(1, fitWidth, fitHeight));

  deviceName.textContent = device.name;
  deviceDimensions.textContent = `${width} × ${height} px`;

  const hasCamera = device.camera !== "none";
  deviceCamera.hidden = !hasCamera || device.camera === "bezel";
  deviceCamera.dataset.shape = device.camera;

  for (const option of deviceMenu.querySelectorAll(".device-option")) {
    const selected = option.dataset.deviceId === device.id;
    option.classList.toggle("is-selected", selected);
    option.setAttribute("aria-checked", String(selected));
  }
}

function applyBackground(value) {
  stage.style.setProperty("--preview-background", value);
  background.value = value;
  backgroundHex.value = value.toUpperCase();
  backgroundHex.setAttribute("aria-invalid", "false");
  backgroundHelp.hidden = true;
}

devicePicker.addEventListener("click", () => {
  deviceMenu.hidden = !deviceMenu.hidden;
  devicePicker.setAttribute("aria-expanded", String(!deviceMenu.hidden));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !deviceMenu.hidden) {
    deviceMenu.hidden = true;
    devicePicker.setAttribute("aria-expanded", "false");
    devicePicker.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!deviceMenu.hidden && !event.target.closest(".device-picker")) {
    deviceMenu.hidden = true;
    devicePicker.setAttribute("aria-expanded", "false");
  }
});

orientationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setOrientation(button.dataset.orientation);
    updatePreview();
  });
});

familyButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const family = button.dataset.family;
    const device = getDevice();
    if ((family === "mobile") !== (device.group === "Mobile")) {
      activeDeviceId = family === "mobile" ? "iphone-16-pro" : "ipad-mini";
      setOrientation("portrait");
    }
    setFamily(family);
    updatePreview();
  });
});

deviceColor.addEventListener("change", updatePreview);
background.addEventListener("input", () => applyBackground(background.value));
backgroundHex.addEventListener("input", () => {
  const value = backgroundHex.value.trim();
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    applyBackground(value);
  } else {
    backgroundHex.setAttribute("aria-invalid", "true");
    backgroundHelp.hidden = false;
  }
});

document.querySelector("#settings-toggle").addEventListener("click", () => {
  settingsPanel.hidden = !settingsPanel.hidden;
  workspace.classList.toggle("settings-hidden", settingsPanel.hidden);
  document.querySelector("#settings-toggle").setAttribute("aria-expanded", String(!settingsPanel.hidden));
});
document.querySelector("#close-settings").addEventListener("click", () => {
  settingsPanel.hidden = true;
  workspace.classList.add("settings-hidden");
  document.querySelector("#settings-toggle").setAttribute("aria-expanded", "false");
});

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement && stage.requestFullscreen) {
    await stage.requestFullscreen();
    fullscreenButton.textContent = "Exit preview";
  } else if (document.fullscreenElement && document.exitFullscreen) {
    await document.exitFullscreen();
    fullscreenButton.textContent = "Open preview";
  }
});

document.addEventListener("fullscreenchange", () => {
  fullscreenButton.textContent = document.fullscreenElement ? "Exit preview" : "Open preview";
});
window.addEventListener("resize", updatePreview);

renderDeviceMenu();
applyBackground(background.value);
updatePreview();
