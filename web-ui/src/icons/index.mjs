// `export *` only: a named re-export here would make esbuild, splitting an app,
// put every icon any route draws into the chunk the routes share.
export * from "./data.mjs";
export * from "./svg.mjs";
