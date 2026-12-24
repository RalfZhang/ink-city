<div align="center">
  <img src="apps/desktop/src-tauri/icons/app-icon.svg" height="120" alt="InkCity" />
  <h1>InkCity</h1>
  <p>Your desktop wallpaper, redrawn every day as the road map of a different city.</p>
  <div>

  [![Release](https://img.shields.io/github/v/release/RalfZhang/ink-city)](https://github.com/RalfZhang/ink-city/releases/latest)
  [![Downloads](https://img.shields.io/github/downloads/RalfZhang/ink-city/total)](https://github.com/RalfZhang/ink-city/releases)
  [![License: MIT](https://img.shields.io/github/license/RalfZhang/ink-city)](https://github.com/RalfZhang/ink-city/blob/main/LICENSE)
  [![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey)]()
  </div>
</div>

InkCity is a small cross-platform (macOS + Windows + Linux) desktop app. Every day at midnight it picks a city, renders its road network as an ink-on-paper map sized to your screen, and sets it as your wallpaper.

## Screenshots

<div align="center">
  <img src="docs/wallpaper.png" alt="Example wallpaper" />
</div>

## Installation

These links always download the latest release. Every version, plus the Windows `.msi`, is on the [releases page](https://github.com/RalfZhang/ink-city/releases).

- Windows (x64): download [InkCity_x64-setup.exe](https://github.com/RalfZhang/ink-city/releases/latest/download/InkCity_x64-setup.exe) and run the installer.
- macOS: download [InkCity_AppleSilicon.dmg](https://github.com/RalfZhang/ink-city/releases/latest/download/InkCity_AppleSilicon.dmg) or, for an Intel Mac, [InkCity_Intel.dmg](https://github.com/RalfZhang/ink-city/releases/latest/download/InkCity_Intel.dmg), open it, and drag the app to your Applications folder.
- Linux (x86_64): download [InkCity_amd64.deb](https://github.com/RalfZhang/ink-city/releases/latest/download/InkCity_amd64.deb) (Debian/Ubuntu) or [InkCity_x86_64.rpm](https://github.com/RalfZhang/ink-city/releases/latest/download/InkCity_x86_64.rpm) (Fedora/openSUSE) and install it with your package manager. Built against Ubuntu 24.04, so glibc 2.39 or newer.
  <details>
  <summary>Linux notes</summary>

  Setting the wallpaper is not a standard Linux API, so support is per-desktop. **GNOME** (including Ubuntu, Pop!\_OS, Zorin), **KDE Plasma** and **XFCE** are the supported set, on both X11 and Wayland. Cinnamon, MATE, Deepin, LXQt/LXDE and the wlroots compositors (sway, Hyprland, river, niri — via `swww`, `hyprpaper` or `swaybg`) are handled on a best-effort basis; if yours isn't covered, [open an issue](https://github.com/RalfZhang/ink-city/issues) saying which desktop you use.

  Two more things worth knowing:

  - InkCity lives in the system tray. **GNOME 45+ ships no tray** unless you install the [AppIndicator extension](https://extensions.gnome.org/extension/615/appindicator-support/) — without it InkCity opens its settings window at login instead of hiding, so you always have a way in, but installing the extension gives you the intended experience.
  - **There are no in-app updates on Linux.** The packages are owned by your package manager, not by InkCity, so the update controls are hidden and nothing phones home for a version check — install a newer release the same way you installed this one. Watch the [releases page](https://github.com/RalfZhang/ink-city/releases) (or subscribe to it) to hear about new versions. There's no AppImage yet, which is what would normally carry self-updates; see [issue tracker](https://github.com/RalfZhang/ink-city/issues) if you want one.
  -
  </details>

## Features

- **A new city every day** — drawn from ~1000 of the world's most notable cities, with no city repeating within a month and no country within five days.
- **Real road data** — road geometry from OpenStreetMap, rendered to cover-fit your screen without stretching.
- **Themeable maps** — Light / Dark / Follow-system map palettes, each with customizable background and line colors, plus three line-weight presets (Minimal / Standard / Bold).
- **Mondrian palette** — the very same street grid repainted as a De Stijl composition: black roads on warm white, with a scattering of real city blocks filled in primary colors, and a night version of the same poster for the dark theme. Pick it in the Style tab in place of your own colors.

## Data sources & licenses

- Road map data © **OpenStreetMap** contributors, licensed under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).
- City list from [**GeoNames**](https://www.geonames.org/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

These attributions are also shown in the app's **About** tab.

## Credits

- App icon and map visual design — **Jie Xu**

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/RalfZhang/ink-city/issues). For bug reports, please include your OS version and, if relevant, the city/date that triggered the problem.

## License

InkCity's own source code is released under the [MIT License](LICENSE). The data it displays is licensed separately, as described above.
