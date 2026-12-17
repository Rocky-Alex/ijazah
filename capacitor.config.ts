const config = {
  appId: "com.ijazah.app",
  appName: "Ijazah",
  webDir: "mobile-web",
  server: {
    // Point to your live deployed Ijazah URL (or local LAN IP during dev)
    url: process.env.IJAZAH_APP_URL || "https://ijazah-eight.vercel.app/",
    cleartext: true,
  },
};

export default config;
