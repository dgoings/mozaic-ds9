# DS9 for Mozaic

A [Mozaic](https://github.com/autumn-air/mozaic) extension that runs a terminal's Claude in one of your DS9 sandboxes, on this Mac or in the cloud, while the terminal's shell stays on your Mac. DS9 is a command line, `ds9`, that makes and runs sandboxes for agents. This extension doesn't make DS9; it drives the `ds9` you already have.

Sandboxes lists each sandbox with where it runs, whether it's running, its network, and the terminals using it. Pick one with Use in this terminal, or with Ask Claude in a sandbox… in ⌘P, and the terminal's next prompt to Claude runs there. Claude in a sandbox asks you before it reads anything else of yours in Mozaic.

It needs the [dgoings/mozaic](https://github.com/dgoings/mozaic) fork for now, and the `ds9` command line set up by you. See Needs.

So far it has been tested only against stand-ins for `ds9` and `sbx` (in `tests/fixtures/ds9/`), not against DS9 itself. How DS9 really behaves, in particular how a move to the cloud treats a running conversation and whether Claude is signed in in a cloud sandbox, is unproven until a real run is recorded.

## Install

First install DS9 and run `ds9 setup` yourself. This extension never runs it, never signs you in, and never touches your sign-ins.

```
mozaic ext add https://github.com/dgoings/mozaic-ds9
```

Mozaic builds it, shows what it can do, and asks before adding it.

## What it adds

- A **Sandboxes** section in the right sidebar. Each sandbox shows where it runs (Laptop or Cloud), its state, its network, when a cloud one stops, and the terminals using it, with buttons to use, start, stop, move, bring back and remove it.
- A **New sandbox** sheet, opened with **New sandbox from this folder…** in ⌘P, for the folder of the terminal in front: the name, where it runs, its network, and how the folder's files get in.
- **Ask Claude in a sandbox…** in ⌘P: picks one of your Claude sandboxes for the terminal in front.
- One agent provider per Claude sandbox, with the id `ds9/<sandbox name>`, so a terminal's Claude can run there. Its session bar names the sandbox and its side.
- A `sandboxes` tool for agents, and requests other extensions can ask, such as `run-in-sandbox`, `make-sandbox`, `move-sandbox`, `bring-back` and `remove-sandbox`, on the stream `deckard:ds9`. `wit/ds9.wit` lists them all, with the facts it records.
- Settings under DS9: `ds9-command` (`ds9`), `sbx-command` (`sbx`), `refresh-minutes` (5), `holder-idle-minutes` (30), `reads-without-asking` (`catalog_installed`, `catalog_about`), `offer-acts` (off), `create-on` (`laptop`) and `cloud-ttl` (`8h`).

## What it can do on your Mac

When you add it, Mozaic says it can open panels, read and write your files, run programs on your Mac, and watch files and folders. In practice it watches only its own `jobs/` folder, and runs these programs, and nothing else:

- `ds9` (the `ds9-command` setting): `ds9 ls --json` to list your sandboxes; `start`, `stop`, `create`, `move` and `rm` when you or another extension ask; `exec` to make a git baseline in a new uploaded sandbox and to ask Claude in a moved sandbox for a one-word reply; and, through the carrier, `exec` to package a sandbox's work when you bring it back. It never passes `--force`.
- `node`, found with `/bin/sh -c "command -v node"`, to run its carrier (below) and its long `ds9` calls as jobs that outlive a Mozaic restart.
- `git`, in the folder you make a sandbox from, to read its `origin` remote, its upstream branch and whether it has changes, so a clean checkout of a pushed branch is cloned from GitHub instead of uploaded.
- `/bin/date +%z`, to read your time zone.

The carrier, `link/carrier.mjs`, runs with `node` for each terminal that uses a sandbox. It runs `sbx exec` (the `sbx-command` setting) and `ds9` to reach the sandbox, copies `holder.mjs` and `attach.mjs` into it, and passes Claude's messages back and forth. The first time a sandbox is used, it installs Node 24.23.0 from nodejs.org and Claude's adapter, `@agentclientprotocol/claude-agent-acp` 0.115.0, from registry.npmjs.org, inside the sandbox, checked against pinned hashes.

It writes:

- In Mozaic's cache for it (`cache/extensions/deckard-ds9`): the carrier files in `link/<hash>/` (`carrier.mjs`, `holder.mjs`, `attach.mjs`, `runtime/package.json`, `runtime/package-lock.json`) and the carrier's logs in `logs/`.
- In Mozaic's data for it (`extensions/deckard-ds9`): each sandbox's state in `boxes/`, its jobs in `jobs/`, and work brought back as patch files in `brought-back/`.
- In the folder a sandbox was made from, when you bring its work back: a new branch `ds9/<name>` (or `ds9/<name>-2` and on). It never changes your working tree or the branch you're on.

It asks you before it:

- Uploads a folder to a new sandbox, or makes one in the cloud: the New sandbox sheet waits for you to confirm.
- Moves a sandbox to the cloud, which costs money while it runs: it asks on the sandbox's row and in Needs you.
- Lets Claude in a sandbox use a Mozaic tool that isn't in `reads-without-asking`.

## How it behaves

- A sandbox's Claude runs without permission prompts of its own, so every Mozaic tool call from it is judged on your Mac by the carrier, in `carrier/src/policy.ts`. Tools that change settings or presets are never offered. Memory, Todo and Agenda tools always ask, whatever `reads-without-asking` says. Tools that act, such as running a command in a terminal, are offered only with `offer-acts` on, and then every call asks. A call that names another terminal, stream or panel always asks. Mozaic's records are never offered.
- A card that asks you names the sandbox and its side, and says when its network is open, which means what Claude reads can leave your Mac.
- Mozaic never stops a cloud sandbox. Only DS9's time limit does, set by `cloud-ttl` when a sandbox is made in or moved to the cloud. It warns you 30 minutes before, and offers Move to the laptop.
- A move to the cloud waits up to 30 minutes for you to confirm it. A move with Claude working waits for Claude to finish unless asked to move now, which cuts the turn; the session carries on afterwards.
- A failed or unclear move keeps both copies. Mozaic never removes a copy.
- Remove ends Claude's sessions in the sandbox, then runs `ds9 rm`, which pushes a GitHub clone's work first and refuses if it can't. An uploaded sandbox is never removed by Mozaic: it tells you where its work is and the command to run yourself.
- At most 3 sandboxes are made, 2 moved and 2 brought back at once; at most 3 terminals work in one sandbox; at most 3 New sandbox sheets and 3 move confirmations wait. Past a cap a request fails at once and says to wait.
- It lists your sandboxes again every `refresh-minutes` while Sandboxes is open or a terminal uses one. Claude keeps running in a sandbox with no terminal attached for `holder-idle-minutes`.
- Its facts carry sandbox names, states and DS9's own words, never what Claude was asked or said.

## Needs

- Mozaic with the extension store (`mozaic ext add`), and the `agent` extension that comes with it. It also uses `terminal`, `workspace`, `canvas` and `attention`, which come with Mozaic too, when they're there.
- The `ds9` and `sbx` command lines, installed and set up by you with `ds9 setup`, and `node` on your `PATH`.

It also needs the [dgoings/mozaic](https://github.com/dgoings/mozaic) fork for now, because it uses parts of the `agent` extension that plain Mozaic doesn't have yet. It imports `mozaic:agent@0.14.0`, and plain Mozaic ships 0.13.0. What plain Mozaic lacks:

- Requests: `choose-provider` and `end-session`.
- Queries: `stream-provider`, and `sessions` with its `session-row` record and `session-state` type.
- Fields: `folder` and `place` on the `provider` record, which it fills in for each sandbox's provider.

The window pieces it uses (a section, a sheet, ⌘P commands) are in plain Mozaic too.

[Control](https://github.com/dgoings/mozaic-control) shows Move to the cloud for a session whose provider starts with `ds9/`, by asking `deckard:ds9` for `move-sandbox`.

## Develop

Clone this into your extensions folder (`~/.config/mozaic/extensions/ds9`), then:

```
mozaic build     # builds folds.wasm and reactor.wasm here
mozaic test      # builds, then runs the tests
```

Build and test with `MOZAIC_SDK` pointing at a checkout of the [dgoings/mozaic](https://github.com/dgoings/mozaic) fork. The tests also load the `agent`, `attention`, `terminal` and `workspace` extensions from that checkout, and a transcript from its `extensions/agent/tests/transcripts/`. They start nothing real: Mozaic's test rig only records what the extension asks to run, and the settings point `ds9` and `sbx` at the stand-ins in `tests/fixtures/ds9/`.

The carrier is TypeScript in `carrier/src`, built with [Bun](https://bun.sh) into `link/`, which the extension includes when it builds. Keep `link/` committed and current:

```
cd carrier
bun install
bun run build       # writes ../link
bun run test        # the carrier's tests, against the stand-ins
bun run typecheck
```

One test checks that `link/` matches what `bun run build` makes. `UPDATE_GOLDEN=1 bun run test` rewrites it.

## License

Apache-2.0, the same as Mozaic.
