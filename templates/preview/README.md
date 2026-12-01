# Vole device preview

This standalone preview uses a dark canvas with a compact floating Preview
settings card. The card switches between mobile and larger device families,
offers grouped device presets, frame finishes, orientation, and a background
color picker with editable hex value.

Device presets are grouped as Mobile, Tablet and Desktop. The current list
includes iPhone, Galaxy, Pixel, iPad, MacBook and TV viewports. Select a model to
update the viewport size and camera/notch treatment. The viewport auto-fits the
canvas when the selected device is larger than the available space.

Mobile and tablet viewport presets were checked against this immutable Playwright
device-catalog snapshot on 2026-12-01:
https://github.com/microsoft/playwright/blob/f0d64ab8bfb9f6854bb26766d7b6d1beae705f0c/packages/isomorphic/deviceDescriptorsSource.json
The preview copies CSS viewport dimensions only; it does not depend on Playwright
or emulate physical pixels, device scale factor, user agent, or native browser UI.
Desktop sizes are reference viewports. Camera overlays are visual safe-area hints,
not exact hardware masks or native OS safe-area emulation.
