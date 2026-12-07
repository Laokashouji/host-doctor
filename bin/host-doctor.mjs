#!/usr/bin/env node
import { runCli } from "../src/cli.mjs";

runCli()
  .then((code) => {
    if (typeof code === "number" && code !== 0) process.exit(code);
  })
  .catch((err) => {
    console.error(err?.stack || String(err));
    process.exit(1);
  });
