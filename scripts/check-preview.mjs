import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

class Element {
  constructor(id = "") {
    this.id = id;
    this.dataset = {};
    this.attributes = {};
    this.children = [];
    this.listeners = {};
    this.style = { setProperty: (key, value) => { this.style[key] = value; } };
    this.className = "";
    this.hidden = false;
    this.value = "";
    this.textContent = "";
    this.classList = {
      toggle: (name, force) => {
        const names = new Set(this.className.split(/\s+/).filter(Boolean));
        const enabled = force === undefined ? !names.has(name) : force;
        if (enabled) names.add(name);
        else names.delete(name);
        this.className = [...names].join(" ");
        return enabled;
      },
      add: (name) => this.classList.toggle(name, true),
      remove: (name) => this.classList.toggle(name, false),
    };
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  addEventListener(type, callback) {
    (this.listeners[type] ??= []).push(callback);
  }

  dispatch(type, event = {}) {
    for (const callback of this.listeners[type] ?? []) {
      callback({ key: "", target: this, ...event });
    }
  }

  append(...children) {
    this.children.push(...children);
  }

  focus() {
    this.focused = true;
  }

  querySelectorAll(selector) {
    const descendants = [];
    const visit = (element) => {
      for (const child of element.children) {
        descendants.push(child);
        visit(child);
      }
    };
    visit(this);
    if (selector === ".device-group") {
      return descendants.filter((element) => element.className === selector.slice(1));
    }
    if (selector === ".device-option") {
      return descendants.filter((element) => element.className.split(/\s+/).includes(selector.slice(1)));
    }
    return [];
  }
}

const ids = [
  "preview-stage", "device-frame", "device-menu", "device-picker", "device-name",
  "device-dimensions", "background", "background-hex", "background-help",
  "device-color", "device-camera", "settings-toggle", "close-settings",
  "fullscreen-button",
];
const elements = Object.fromEntries(ids.map((id) => [id, new Element(id)]));
elements["device-frame"].dataset.device = "iphone-16-pro";
elements["preview-stage"].clientWidth = 1200;
elements["preview-stage"].clientHeight = 800;
elements.background.value = "#383838";
elements["background-hex"].value = "#383838";
elements["background-help"].hidden = true;
elements["device-color"].value = "night-sky";
elements["device-menu"].hidden = true;

const orientationButtons = [
  ["portrait", true],
  ["landscape", false],
].map(([orientation, active]) => {
  const button = new Element();
  button.className = "orientation-button";
  button.dataset.orientation = orientation;
  button.setAttribute("aria-pressed", active);
  return button;
});
const familyButtons = ["large", "mobile"].map((family) => {
  const button = new Element();
  button.className = "family-button";
  button.dataset.family = family;
  return button;
});
const settingsPanel = new Element();
settingsPanel.className = "preview-settings";
const workspace = new Element();

const documentListeners = {};
const document = {
  fullscreenElement: null,
  querySelector(selector) {
    if (selector.startsWith("#")) return elements[selector.slice(1)];
    if (selector.startsWith(".orientation-button[")) {
      return orientationButtons.find((button) => button.getAttribute("aria-pressed") === "true");
    }
    if (selector === ".preview-settings") return settingsPanel;
    if (selector === ".preview-workspace") return workspace;
    return null;
  },
  querySelectorAll(selector) {
    if (selector === ".orientation-button") return orientationButtons;
    if (selector === ".family-button") return familyButtons;
    return [];
  },
  createElement: () => new Element(),
  addEventListener(type, callback) {
    (documentListeners[type] ??= []).push(callback);
  },
  dispatch(type, event = {}) {
    for (const callback of documentListeners[type] ?? []) callback(event);
  },
};

const previewScript = fileURLToPath(new URL("../templates/preview/preview.js", import.meta.url));
const previewHtml = fileURLToPath(new URL("../templates/preview/index.html", import.meta.url));
const html = fs.readFileSync(previewHtml, "utf8");
const source = fs.readFileSync(previewScript, "utf8");
for (const [, id] of source.matchAll(/querySelector\("#([^"]+)"\)/g)) {
  assert.ok(html.includes(`id="${id}"`), `preview markup is missing #${id}`);
}

vm.runInNewContext(source, {
  document,
  window: { addEventListener() {} },
  console,
});

const groups = elements["device-menu"].querySelectorAll(".device-group");
assert.equal(groups.length, 3, "all device categories render");
assert.ok(groups.find((group) => group.dataset.deviceGroup === "desktop").hidden);

orientationButtons[1].dispatch("click");
assert.equal(elements["device-frame"].style["--screen-width"], "756px");

familyButtons[0].dispatch("click");
assert.equal(elements["device-frame"].dataset.device, "ipad-mini");
assert.equal(elements["device-frame"].dataset.orientation, "portrait");

const desktopGroup = groups.find((group) => group.dataset.deviceGroup === "desktop");
const macbook = desktopGroup.querySelectorAll(".device-option")
  .find((option) => option.dataset.deviceId === "macbook-air");
macbook.dispatch("click");
assert.equal(elements["device-frame"].dataset.orientation, "landscape");
assert.equal(elements["device-frame"].style["--screen-width"], "1440px");
assert.ok(Number(elements["device-frame"].style.scale) < 1, "large devices auto-fit the canvas");

familyButtons[1].dispatch("click");
assert.equal(elements["device-frame"].dataset.device, "iphone-16-pro");
assert.equal(elements["device-frame"].dataset.orientation, "portrait");

const mobileGroup = groups.find((group) => group.dataset.deviceGroup === "mobile");
const pixel = mobileGroup.querySelectorAll(".device-option")
  .find((option) => option.dataset.deviceId === "pixel-10");
pixel.dispatch("click");
assert.equal(elements["device-name"].textContent, "Pixel 10");
assert.equal(elements["device-dimensions"].textContent, "360 × 732 px");

elements["device-color"].value = "star-white";
elements["device-color"].dispatch("change");
assert.equal(elements["device-frame"].dataset.frameColor, "star-white");

elements["background-hex"].value = "#abcdef";
elements["background-hex"].dispatch("input");
assert.equal(elements["preview-stage"].style["--preview-background"], "#abcdef");
assert.equal(elements.background.value, "#abcdef");
elements["background-hex"].value = "invalid";
elements["background-hex"].dispatch("input");
assert.equal(elements["background-hex"].getAttribute("aria-invalid"), "true");
assert.equal(elements["background-help"].hidden, false);

elements["device-picker"].dispatch("click");
assert.equal(elements["device-menu"].hidden, false);
document.dispatch("click", { target: { closest: () => null } });
assert.equal(elements["device-menu"].hidden, true, "outside click closes the device menu");

elements["settings-toggle"].dispatch("click");
assert.equal(settingsPanel.hidden, true, "settings toggle closes the panel");

console.log("Preview interaction checks passed.");
