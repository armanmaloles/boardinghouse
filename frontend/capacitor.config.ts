import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {

  appId: "com.bordinghouse.app",
  appName: "BordingHouse",
  webDir: "dist",
  server: {
    androidScheme: "https"
  }
};

export default config;