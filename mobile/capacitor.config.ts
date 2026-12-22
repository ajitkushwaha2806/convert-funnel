import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "in.magicscale.leadio",
  appName: "Leadio CRM",
  webDir: "www",
  server: {
    url: "https://leadio.magicscale.in",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
