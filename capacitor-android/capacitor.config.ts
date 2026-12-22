// Copy to project root as capacitor.config.ts after installing @capacitor/cli
const config = {
  appId: "in.magicscale.leadio",
  appName: "Leadio CRM",
  webDir: "public",
  server: {
    url: "https://leadio.magicscale.in",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
