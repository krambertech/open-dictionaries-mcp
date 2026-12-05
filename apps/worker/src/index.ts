import { handle } from "./app";

export default {
  fetch: (request, env, ctx) => handle(request, env, ctx, (input, init) => fetch(input, init)),
} satisfies ExportedHandler<Env>;
