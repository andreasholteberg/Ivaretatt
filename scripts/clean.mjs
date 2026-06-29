// Cross-platform clean: fjerner byggeartefakter (Windows-vennlig, ingen rm -rf).
import { rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
rmSync("server.js", { force: true });
rmSync("server.cjs", { force: true });
