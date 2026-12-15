import { rmSync } from "node:fs";

// Remove stale output (files of modules that were moved or deleted) before compiling.
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
