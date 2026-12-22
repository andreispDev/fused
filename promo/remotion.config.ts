// Remotion build config: the film imports the app's own React code from ../frontend/src.
import path from "node:path";
import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";

const FRONTEND = path.resolve(process.cwd(), "../frontend");
const own = (name: string) => path.resolve(process.cwd(), "node_modules", name);

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
Config.setConcurrency(4);

Config.overrideWebpackConfig((config) => {
  const withTailwind = enableTailwind(config);
  return {
    ...withTailwind,
    resolve: {
      ...withTailwind.resolve,
      // The app's packages live in frontend/node_modules; Remotion's in ours.
      modules: ["node_modules", own(""), path.join(FRONTEND, "node_modules")],
      alias: {
        ...(withTailwind.resolve?.alias ?? {}),
        "@": path.join(FRONTEND, "src"),
        // One React for Remotion and the app, or hooks break.
        react: own("react"),
        "react-dom": own("react-dom"),
        // Dialogs and menus open inside the filmed window, not on the page body.
        "radix-ui$": path.resolve(process.cwd(), "src/shim/radix.tsx"),
        "radix-ui-real$": path.join(FRONTEND, "node_modules/radix-ui"),
      },
    },
  };
});
