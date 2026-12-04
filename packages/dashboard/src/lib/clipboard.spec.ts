import { afterEach, describe, expect, it, vi } from "vitest"

import { copyText, csvToSheetRows, parseCsv } from "./clipboard"

describe("parseCsv", () => {
  it("handles quoted cells, doubled quotes and embedded newlines", () => {
    expect(parseCsv('a,b\n"x, y","say ""hi""\nthere"\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"\nthere'],
    ])
  })

  it("accepts CRLF and a missing trailing newline", () => {
    expect(parseCsv("a,b\r\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ])
  })

  it("keeps empty cells", () => {
    expect(parseCsv("a,,c\n")).toEqual([["a", "", "c"]])
  })
})

describe("csvToSheetRows", () => {
  it("drops the header and separates cells with tabs", () => {
    const csv =
      'date,project,description,hours\n2025-08-02,velo,"fix, test",1.50\n2025-08-03,web,docs,0.25\n'
    expect(csvToSheetRows(csv)).toBe(
      "2025-08-02\tvelo\tfix, test\t1.50\n2025-08-03\tweb\tdocs\t0.25",
    )
  })

  it("flattens tabs and line breaks inside a cell so it stays one cell", () => {
    const csv = 'date,project,description,hours\n2025-08-02,velo,"line one\nline\ttwo",1.00\n'
    expect(csvToSheetRows(csv)).toBe("2025-08-02\tvelo\tline one line two\t1.00")
  })

  it("is empty when there are only headers", () => {
    expect(csvToSheetRows("date,project,description,hours\n")).toBe("")
  })
})

describe("copyText", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("writes a ClipboardItem when supported, accepting pending text", async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    const items: Record<string, Promise<Blob>>[] = []
    vi.stubGlobal(
      "ClipboardItem",
      class {
        constructor(data: Record<string, Promise<Blob>>) {
          items.push(data)
        }
      },
    )
    vi.stubGlobal("navigator", { clipboard: { write, writeText: vi.fn() } })
    await copyText(Promise.resolve("a\tb"))
    expect(write).toHaveBeenCalledTimes(1)
    expect(await (await items[0]["text/plain"]).text()).toBe("a\tb")
  })

  it("falls back to writeText", async () => {
    vi.stubGlobal("ClipboardItem", undefined)
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal("navigator", { clipboard: { writeText } })
    await copyText(Promise.resolve("a\tb"))
    expect(writeText).toHaveBeenCalledWith("a\tb")
  })

  it("throws when the clipboard is unavailable", async () => {
    vi.stubGlobal("navigator", {})
    await expect(copyText("x")).rejects.toThrow("Clipboard access isn't available")
  })
})
