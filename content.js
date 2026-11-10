// Function to parse CSV data into an array of objects
function parseCSV(csvData) {
  const lines = csvData.split("\n");
  const headers = lines[0].split(",");
  const result = [];

  for (let i = 1; i < lines.length; i++) {
    const currentLine = lines[i].split(",");
    if (currentLine.length !== headers.length) continue;

    const entry = {};
    for (let j = 0; j < headers.length; j++) {
      entry[headers[j]] = currentLine[j];
    }
    result.push(entry);
  }

  return result;
}

function fetchData(csvUrl) {
  return fetch(csvUrl)
    .then((response) => response.text())
    .then((csvData) => {
      console.log("parsing CSV data...");
      const parsedData = parseCSV(csvData);
      return parsedData;
    })
    .catch((error) => {
      console.error(`Error fetching csv for ${csvUrl}:`, error);
    });
}

function createCell(text, row) {
  const ratingCell = document.createElement("td");
  ratingCell.innerText = text;
  row.appendChild(ratingCell);
}

function whichAge() {
  const documentText = document.getElementById("content").textContent;
  const words = documentText.split(/\s+/);
  return [
    words.includes("9U"),
    words.includes("10U"),
    words.includes("11U") || words.includes("12U") || words.includes("14U") || words.includes("16U") || words.includes("18U")
  ];
}

(async () => {
  const table = document.querySelector("table.ruler > tbody");
  const rows = table.querySelectorAll("tr");

  const [isu9, isu10, isCombined] = whichAge();

  console.log(isu9, isu10, isCombined);

  if (!isu9 && !isu10 && !isCombined) return;

  const containerUrl = "https://ltascrape.blob.core.windows.net/files";
  // Container-scoped read-only SAS, expires 2029-12-01
  const sas = "?sp=r&st=2026-11-09T23:05:54Z&se=2029-12-01T07:20:54Z&spr=https&sv=2026-02-06&sr=c&sig=L8Fbvrx0XIEDyjiyxvS2qio1kXOGkh2oYHKLltiwwc0%3D";

  const dataurl = `${containerUrl}/${isu9 ? "u9" : isu10 ? "u10" : "combined"}.csv${sas}`;

  const players = await fetchData(dataurl);

  const playerCellIndex = Array.from(
    document.querySelectorAll("table.ruler > thead td")
  ).findIndex((header) => ["Player", "Name"].includes(header.innerText.trim())) + 1;

  if (playerCellIndex === 0) {
    console.log("No player header found");
    return;
  }

  rows.forEach((row) => {
    const playerCell = row.querySelector(
      `td:nth-child(${playerCellIndex})`
    );

    if (playerCell) {
      const player = players.find(
        (item) =>
          item.player?.toLowerCase() == playerCell.innerText?.toLowerCase()
      );
      createCell(player ? player?.form : "0", row);
      createCell(player ? player?.county : "", row);
      createCell(player ? player?.year : "", row);
      createCell(player ? player?.wtnsingles : "", row);
    }
  });

  const unsortedRows = Array.from(rows);

  // sort rows
  unsortedRows.sort((a, b) => {
    let cellA, cellB;
    try {
      cellA = parseFloat(a.cells[playerCellIndex * 2].innerText);
      cellB = parseFloat(b.cells[playerCellIndex * 2].innerText);
    } catch {
      return -99;
    }
    return cellB - cellA;
  });

  table.innerHTML = "";
  unsortedRows.forEach((row) => {
    table.appendChild(row);
  });
})();
