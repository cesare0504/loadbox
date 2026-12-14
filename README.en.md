# LoadBox · 装柜吧 v1.27

[简体中文 README](README.md)

A 3D load planner built for textile and apparel shipping teams, with support for fabric rolls, accessory cartons, pallets, and finished-goods cartons. Switch between English and Simplified Chinese. No installation, login, or server is needed.

## Quick start

**[Open LoadBox in your browser](https://loadbox-cn.pages.dev/)** · Plan a load, check the 3D view and export a loading list on your phone or computer without signing in. The “offline” label refers to local calculation. Plans and loading records stay in this browser.

For six-digit device pairing, continue using the [original sync site](https://cargo-workbench-sync.ybx1247185403.chatgpt.site). Sync is not enabled on the new site. Before switching sites or devices, export a full backup under **Loading log** and import the JSON under **Examples / New plan**. Browser records do not transfer automatically.

### Offline use

1. [Download the offline ZIP](https://github.com/cesare0504/loadbox/releases/latest/download/LoadBox-offline.zip) and extract it.
2. Open the extracted `index.html` in Chrome or Edge. The single file is self-contained and works without internet access.
3. Use the language switch at the top. Choose **Examples / New plan** to try a sample load, or start with your own cargo.

The repository retains the earlier sync server source for reference. The offline ZIP does not include or use those files.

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
