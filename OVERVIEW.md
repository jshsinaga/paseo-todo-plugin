One todo list for every agent in Paseo, whichever agent harness you use. It looks like part of Paseo: a clean box in the chat, with no extra panels or pop-ups.

## How it works

The plugin gives each agent a `todo_write` tool. When a task has several steps, the agent writes its list and you watch it move along:

- An empty circle is a task that is waiting.
- A spinner is the task being worked on.
- A check mark is a finished task.

The box opens while the agent works. When the agent is done or stopped, the box moves below the reply and folds into one line such as `4/4 tasks`. Click it to see the list again.

Short questions and one step tasks get no list. You can always ask the agent to make one.

## Setup

There is nothing to configure. It needs Paseo 0.19.2 or later with plugins and agent tools turned on.

## Data and permissions

- Each agent receives the tool and a short instruction on when to use it. The instruction and the tool results go to your agent's provider, like the rest of the conversation.
- Todo lists are saved in the agent's chat history on your Paseo host. The plugin makes no network requests and does not read your files.
- The plugin approves permission requests for its own `todo_write` tool on Claude Code and Codex, so the agent does not stop to ask you there. On OpenCode the permission name does not identify which server owns the tool, so Paseo asks you before the agent writes its list. All other permissions are unchanged.

## Limits

- Tested with OpenCode and Claude Code. Other agent harnesses get the same tool but have not been tested yet.
- Some harnesses do not accept the extra instruction. With those, you may need to ask for a todo list.
- A subagent can overwrite its parent's list. The agent is told not to let subagents use the tool.
- The box has been checked in the desktop and web layouts, including a narrow window. The native phone apps have not been tested.
