import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, it } from "vitest"

const repo = fileURLToPath(new URL("../../", import.meta.url))
const committed = join(repo, "link")
const build = join(repo, "carrier", "build.ts")

it("keeps the committed carrier, holder and attach bundles current", { timeout: 60_000 }, () => {
  const out = process.env.UPDATE_GOLDEN ? committed : mkdtempSync(join(tmpdir(), "mozaic-ds9-bundles-"))
  try {
    const built = spawnSync("bun", [build, out], { cwd: repo, encoding: "utf8" })
    expect(built.status, built.stderr).toBe(0)
    for (const name of [
      "carrier.mjs",
      "holder.mjs",
      "attach.mjs",
      "runtime/package.json",
      "runtime/package-lock.json",
    ]) {
      expect(
        readFileSync(join(out, name), "utf8") === readFileSync(join(committed, name), "utf8"),
        `link/${name} is out of date; run UPDATE_GOLDEN=1 bun run test in carrier/`,
      ).toBe(true)
    }
  } finally {
    if (out !== committed) rmSync(out, { recursive: true, force: true })
  }
})
