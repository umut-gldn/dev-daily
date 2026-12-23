// The production address comes from Vercel, so a request header cannot change the links
export const getSiteUrl = (req) => {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return domain ? `https://${domain}` : `http://${req.headers.host}`;
};
