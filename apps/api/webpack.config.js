const path = require("path");

module.exports = function (options) {
  const prev = options.externals;
  const wrapped = function (ctx, cb) {
    const request = ctx && ctx.request;
    if (request && String(request).startsWith("@adscenter/")) return cb();
    if (typeof prev === "function") return prev(ctx, cb);
    if (Array.isArray(prev) && typeof prev[0] === "function") return prev[0](ctx, cb);
    cb();
  };
  return {
    ...options,
    externals: [wrapped],
    entry: {
      main: "./src/main.ts",
      worker: "./src/worker.ts",
    },
    output: {
      ...(options.output || {}),
      filename: "[name].js",
    },
    resolve: {
      ...options.resolve,
      alias: {
        ...(options.resolve && options.resolve.alias),
        "@adscenter/shared": path.resolve(__dirname, "../../packages/shared/src"),
        "@adscenter/db": path.resolve(__dirname, "../../packages/db/src"),
      },
      extensions: [".ts", ".js", ".json"],
    },
  };
};
