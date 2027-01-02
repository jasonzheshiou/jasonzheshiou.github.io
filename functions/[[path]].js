const RETIRED_PATHS = new Set([
  "/posts/2026-10-19-two-in-five",
  "/guide",
  "/guide/index.html",
  "/guide/films",
  "/guide/films.html",
  "/card-forge",
  "/card-forge/index.html",
  "/reverse-04",
  "/reverse-04.html",
  "/index-original",
  "/index-original.html",
  "/404",
  "/404.html",
  "/src/layouts/console",
  "/src/layouts/console.html",
  "/assets/sprite",
  "/assets/sprite.html",
  "/assets/pixel-sprite",
  "/assets/pixel-sprite.html",
]);

function isRetired(pathname) {
  let path = pathname.replace(/\/+$/, "") || "/";
  if (path.endsWith("/index")) {
    path = path.slice(0, -"/index".length) || "/";
  }
  return RETIRED_PATHS.has(path);
}

export function onRequest(context) {
  const pathname = new URL(context.request.url).pathname;
  if (isRetired(pathname)) {
    return new Response("Not found\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    });
  }
  return context.next();
}
