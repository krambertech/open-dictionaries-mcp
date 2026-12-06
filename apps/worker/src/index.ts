import { handle } from "./app";

export default {
  fetch: (request, env, ctx) =>
    handle(request, env, ctx, {
      upstream: (input, init) => fetch(input, init),
      cache: caches.default,
    }),
} satisfies ExportedHandler<Env>;
