require("dotenv").config();

const app = require("./app");
const connectDatabase = require("./config/db");

const port = process.env.PORT || 5001;

const start = async () => {
  try {
    await connectDatabase();
    const server = app.listen(port, () => {
      console.log(`API listening on port ${port}`);
    });

    server.on("error", (error) => {
      if (error.code === "EADDRINUSE") {
        console.error(`Port ${port} is already in use. Stop the existing process or change PORT in .env.`);
        process.exit(1);
      }

      console.error("Failed to start HTTP server", error);
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
};

start();
