export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  AUTH_SECRET: process.env.AUTH_SECRET ?? "change-me-in-local-dev",
  TURBODB_DATA_DIR: process.env.TURBODB_DATA_DIR ?? "./data/turbodb",
};
