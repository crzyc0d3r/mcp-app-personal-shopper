// Type-safe hooks generated from the server definition: tool names, inputs and
// outputs are inferred from `AppType`, so the view cannot call a tool that
// does not exist or pass the wrong arguments.
import { generateHelpers } from "skybridge/web";
import type { AppType } from "./server.js";

export const { useToolInfo, useCallTool } = generateHelpers<AppType>();
