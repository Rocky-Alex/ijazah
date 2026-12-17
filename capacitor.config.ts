const config = {
  appId: "com.ijazah.app",
  appName: "Ijazah",
  webDir: "public",
  server: {
    // Point to your live deployed Ijazah URL (or local LAN IP during dev)
    url: process.env.IJAZAH_APP_URL || "http://localhost:3000",
    cleartext: true,
  },
};

export default config;
