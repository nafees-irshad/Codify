export const configController = ({ appConfig }) => ({
  get: (req, res) =>
    res.json({
      defaultModel: appConfig.defaultModel,
      hasApiKey:
        typeof appConfig.hasApiKey === "function"
          ? appConfig.hasApiKey()
          : Boolean(appConfig.apiKey),
    }),
});
