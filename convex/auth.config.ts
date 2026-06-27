const authConfig = {
  providers: [
    {
      // CONVEX_SITE_URL is provided automatically by the Convex deployment.
      domain: process.env.CONVEX_SITE_URL,
      applicationID: "convex",
    },
  ],
};

export default authConfig;
