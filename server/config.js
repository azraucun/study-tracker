const { MONGODB_URI, PORT = "3000", NODE_ENV = "development" } = process.env;

if (!MONGODB_URI || !MONGODB_URI.trim()) {
  console.error("Missing required environment variable: MONGODB_URI");
  process.exit(1);
}

const port = Number(PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Invalid PORT");
  process.exit(1);
}

const config = Object.freeze({
  port,
  mongodbUri: MONGODB_URI,
  nodeEnv: NODE_ENV
});

export default config;