/** Parses RFC 4180 CSV (quoted cells, doubled quotes, embedded newlines) into rows of cells. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        quoted = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ",") {
      row.push(cell)
      cell = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else {
      cell += ch
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

// A tab or line break inside a cell would split it across columns or rows when pasted.
const sheetCell = (value: string): string => value.replace(/[\t\r\n]+/g, " ").trim()

/**
 * Turns the export CSV into tab-separated rows without the header row, which spreadsheets
 * (Google Sheets, Excel) split into cells on paste.
 */
export function csvToSheetRows(csv: string): string {
  return parseCsv(csv)
    .slice(1)
    .map((row) => row.map(sheetCell).join("\t"))
    .join("\n")
}

/**
 * Copies text to the system clipboard. Call it synchronously from the click handler, passing
 * text that is still being fetched as a promise: Safari only allows clipboard writes during the
 * user gesture, and `ClipboardItem` accepts a pending value so the gesture isn't lost.
 */
export async function copyText(text: string | Promise<string>): Promise<void> {
  const clipboard = navigator.clipboard
  if (!clipboard) throw new Error("Clipboard access isn't available")
  if (typeof ClipboardItem !== "undefined" && clipboard.write) {
    const blob = Promise.resolve(text).then((t) => new Blob([t], { type: "text/plain" }))
    await clipboard.write([new ClipboardItem({ "text/plain": blob })])
    return
  }
  if (!clipboard.writeText) throw new Error("Clipboard access isn't available")
  await clipboard.writeText(await text)
}
