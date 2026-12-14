# LoadBox · 装柜吧 v2.0.0

[简体中文 README](README.md)

A 3D load planner built for textile and apparel shipping teams, with support for fabric rolls, accessory cartons, pallets, and finished-goods cartons. Switch between English and Simplified Chinese. No installation, login, or server is needed.

## Quick start

**[Open LoadBox in your browser](https://loadbox-cn.pages.dev/)** · Plan a load, check the 3D view and export a loading list on your phone or computer without signing in. Calculations run locally. Cloud storage is opt-in.

If the pairing button is available, create a vault and enter its one-time six-digit code on the second device within five minutes. Compare the fingerprints before approving. Sync manually after edits. Back up both versions if a conflict occurs. The [original site](https://cargo-workbench-sync.ybx1247185403.chatgpt.site) has separate storage and codes. Before switching sites or devices, export a full backup under **Loading log** and import the JSON under **Examples / New plan**. Browser records do not transfer automatically.

### Offline use

1. [Download the offline ZIP](https://github.com/cesare0504/loadbox/releases/latest/download/LoadBox-offline.zip) and extract it.
2. Open the extracted `index.html` in Chrome or Edge. The single file is self-contained and works without internet access.
3. Use the language switch at the top. Choose **Examples / New plan** to try a sample load, or start with your own cargo.

The offline ZIP never connects to a server. [Get v1.27](https://github.com/cesare0504/loadbox/releases/tag/v1.27.0).

## v2.0 · Guided setup and joint packing

- Select a container before setting rules and entering cargo. Review the suggested stack limits and adjust them as necessary.
- Compare grouped layouts under weight, orientation and stack constraints. Check missing quantities, three views, loading lists and actual records.
- The 40HQ regression case fits 300 rolls, 200 large cartons and 491 small cartons at 28,685 kg. Just 5 kg remains. Verify concentrated loads, support, securing and door clearance on site.
- On Node.js 22.13+ run npm test or npm run build. Outputs are dist/offline, dist/static and dist/pages. For sync, bind a dedicated D1 database as DB. The first API request creates tables. The server stores work snapshots after vault creation. Protect paired devices.

## New in v1.20: separate sizes and three views

- Enable **Separate by package specification** in Loading rules. Cargo of the same type and entered exterior dimensions shares a zone: length and outer diameter for rolls; length, width and height for cartons and pallets. No order numbers are needed. Different groups do not mix or stack across zones.
- To specify sequence, enter a group order on any matching line. Lower numbers go in first, starting at the front; unnumbered groups follow the list. If fixed locations or a manual accessory zone conflict, clear those rules or turn grouping off. Keeping groups separate can reduce loaded capacity.
- The A4 loading sheet uses matching R/B/P codes across top, side and door-end views, with a size-based list and a space for on-site changes. View overlaps can obscure cargo; refer to the table for counts.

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
