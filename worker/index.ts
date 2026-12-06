import { handleCardImage } from "./og";
import { handlePage } from "./page";

export default {
  fetch: (request, env, ctx) => {
    const { pathname } = new URL(request.url);

    if (pathname.startsWith("/og/")) {
      return handleCardImage(request, env, ctx);
    }

    return handlePage(request, env);
  },
} satisfies ExportedHandler<Env>;
