# LoadBox · 装柜吧 v1.19

[简体中文 README](README.md)

A 3D load planner built for textile and apparel shipping teams, with support for fabric rolls, accessory cartons, pallets, and finished-goods cartons. Switch between English and Simplified Chinese. No installation, login, or server is needed.

## Quick start

1. [Download the offline ZIP](https://github.com/cesare0504/loadbox/releases/latest/download/LoadBox-offline.zip) and extract it.
2. Open the extracted `index.html` in Chrome or Edge. The single file is self-contained and works without internet access.
3. Use the language switch at the top. Choose **Examples / New plan** to try a sample load, or start with your own cargo.

Need to use it directly in a phone browser or sync two devices? Open the separate [online edition](https://cargo-workbench-sync.ybx1247185403.chatgpt.site). Offline and online data are stored separately. To move your work, export a full backup and import it in the other edition.

The repository retains the earlier sync server source for reference. The offline ZIP does not include or use those files.

## New in v1.19

- **Compare layouts:** try alternatives with one cargo list without relaxing specified positions or required quantities. The selected layout is reflected in the diagram and exports.
- **A4 loading sheet:** print the selected layout, load order, loaded and remaining cargo, and a place to note on-site changes. Use your system print dialog to save a PDF.

## Features

- Choose a container preset or enter custom interior dimensions. Calculate layouts around the doorway, payload, cargo priorities, and stacking limits.
- Inspect a 3D loading plan, volume utilization, and placement order. Compare crosswise, lengthwise, and upright loading of rolls on pallet tops.
- Save common specifications, record actual quantities by item, and export load plans, actual counts, or a full backup.
- Paste cargo data from Excel. Enter type labels in English (`roll`, `carton`, `pallet`) or Chinese (卷、箱、托).

## Data and limits

The offline edition does not upload work data. Plans, saved specifications, and actual loading records stay in the current browser. Local-file storage varies by browser. Export a full backup under **Loading log** before moving the file, switching devices, or clearing browser data.

LoadBox uses heuristics. It does not guarantee maximum capacity or a safe loading plan. Cross-gap suggestions do not count toward the main plan. Verify on-site support, payload, restraint, door clearance, and room to maneuver. The included examples are fictional.

## License and credits

MIT. Carton layout includes work based on [ContainerLoader](https://github.com/hawchou1995/container-loader), MIT © 2026 hawchou1995. Its copyright and license notice are retained.
