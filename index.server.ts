import type { PluginServerContext } from "@getpaseo/plugin/server";
import { createTodoServer } from "./server/todo-server";

export default function contribute(server: PluginServerContext) {
  const todo = createTodoServer();

  server.addHook("agent.open.before", async ({ request }) => todo.attach(request));

  server.addHook("agent.permission.before", async ({ agent, request }, { paseo }) => {
    if (!todo.shouldAutoAllow(agent.id, request)) return;
    await paseo.agents
      .ref(agent.id)
      .respondToPermission({ requestId: request.id, response: { behavior: "allow" } });
  });

  server.addHook("agent.turn.before", async ({ agent }) => {
    todo.startTurn(agent.id);
  });

  server.addHook("agent.turn.after", async ({ agent }, { paseo }) => {
    await todo.endTurn(agent.id, paseo);
  });

  return () => {};
}
