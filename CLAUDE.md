# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A Manifest V3 Chrome extension (no build step, no dependencies, no tests, no linter) that augments LTA tournament entry pages (`https://competitions.lta.org.uk/sport/event.aspx*`) with extra columns: form, county, year of birth and WTN singles. The whole extension is `content.js` (a content script) plus `manifest.json`.

## Development

- Load unpacked: `chrome://extensions` → enable Developer mode → "Load unpacked" → select this directory. After editing `content.js`, click reload on the extension and refresh the LTA page.
- Release: bump `version` in `manifest.json`, then zip the extension files into `extension.<version>.zip` (e.g. `extension.1.0.7.zip`) for upload to the Chrome Web Store. The zip is a build artifact of the manifest + `content.js` + `images/`.

## Architecture

`content.js` is a single async IIFE that runs on page load:

1. `whichAge()` scans the text of `#content` for age-group tokens (`9U`, `10U`, or `11U`/`12U`/`14U`/`16U`/`18U`) to decide which dataset applies. Pages with none of these are left untouched. 11U–18U all share the "combined" dataset.
2. It fetches one of three CSVs (`u9.csv`, `u10.csv`, `combined.csv`) from the Azure Blob container `ltascrape.blob.core.windows.net/files`, appending the shared SAS query string. The CSVs are produced by a separate scraper that is not in this repo; the columns the extension relies on are `player`, `form`, `county`, `year`, `wtnsingles`. Adding a new displayed column means adding it to the scraper's CSV first, then adding a `createCell` call in the row loop.
3. `parseCSV` is a naive `split(",")` parser: rows whose field count differs from the header (including any field containing a comma) are silently dropped.
4. The entries table (`table.ruler > tbody`) is located, the "Player"/"Name" header column is found, and each row's player cell is matched case-insensitively against `player` in the CSV. Four `<td>`s are appended per row (unmatched players get form `"0"` and blanks).
5. Rows are then re-sorted descending by the form column and the tbody is rebuilt.

## Gotchas

- A single container-scoped read-only SAS (`sr=c`) is hardcoded as the `sas` constant in `content.js` and covers all three CSVs. It expires 2029-12-01 (`se=` param). When it expires the fetch returns an error body, `parseCSV` yields no rows, and every player silently shows form `"0"`. Check this first if the extension appears to "do nothing"; renew by generating a new container SAS and replacing the `sas` string.
- The sort reads the form column via `a.cells[playerCellIndex * 2]`, which only points at the appended form cell if the original row has exactly `playerCellIndex * 2` cells. If LTA changes the table layout, this index breaks; computing it from the original column count would be more robust.
- Name matching is exact on the displayed text, so format differences between the LTA site and the scraped CSV result in unmatched players.
