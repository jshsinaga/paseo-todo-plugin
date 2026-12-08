<p align="center">
  <img src="assets/icon.png" alt="" width="96">
</p>

<h1 align="center">Agent Todo</h1>

<p align="center">One todo list for every agent in Paseo. Clean, simple, and it feels native.</p>

![The todo box while the agent is working](assets/screenshot-running.png)

## Why

Different agent harnesses show todos differently, or not at all. Agent Todo gives every agent in
Paseo the same `todo_write` tool and the same view, so you can always see what the agent plans to do,
what it is doing now, and what is done.

## What you see

| Icon | Meaning |
| --- | --- |
| Empty circle | Waiting |
| Spinner | In progress |
| Check mark | Done |

- The box opens while the agent works.
- When the agent finishes or is stopped, the box moves below the reply and folds into one line.
- Click the line to open the list again.

![The finished list below the agent's reply](assets/screenshot-done.png)

## Install

You need Paseo 0.19.2 or later, with plugins and agent tools turned on.

```bash
paseo plugin add git:jshsinaga/paseo-todo-plugin
```

Plugins are trusted code with no sandbox, so read the source before you install it. The Paseo app
may ask you to allow the plugin under **Settings → Plugins** before its UI appears.

There is nothing to configure.

## How it works

- The server adds the `todo_write` tool and a short instruction to every agent. Background agents are
  skipped.
- Agents use it for tasks with several steps, or when you ask for a todo list.
- Each turn gets one box in the chat history.
- Permission requests for `todo_write` are approved automatically on Claude Code and Codex. On OpenCode
  Paseo asks you, because the tool name does not identify its server. Other permissions are unchanged.
- The plugin makes no network requests and does not read your files.

## Limits

- Tested with OpenCode and Claude Code. Other harnesses are not tested yet.
- Some harnesses do not accept the extra instruction, so you may need to ask for a todo list.
- A subagent can overwrite its parent's list.
- The native phone apps are not tested.
- If the plugin or Paseo restarts during a turn, that turn's box may keep spinning.

## Development

```bash
npm install
npm run typecheck
npm test
paseo plugin install /absolute/path/to/paseo-todo-plugin
```

After a code change, run `paseo plugin reload todo`.

## License

[MIT](LICENSE)
