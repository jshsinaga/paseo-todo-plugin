const RULES = `Use it when a task has 3 or more distinct steps, when the user gives several requests at once, or when the user asks for a todo list, plan, or checklist. Do not use it for questions, conversation, or a single trivial step.
When you use it: keep items to what the user asked for; mark exactly one item in_progress before you work on it; mark it completed as soon as it is done; do not add items the user did not ask for without telling them.
Only the main agent maintains the list. Subagents must not call this tool.`;

export const TOOL_DESCRIPTION = `Create or replace your todo list for the current task. Each call sends the whole list. The user sees the list in Paseo.
${RULES}`;

export const TODO_SYSTEM_PROMPT = `You have a todo_write tool (it may be listed as mcp__paseo__todo_write or paseo_todo_write). It shows the user what you will do, are doing, and have done.
${RULES}`;
