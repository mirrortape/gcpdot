import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { registerRoutes } from "./routes/index.js";
import { startIngestionScheduler } from "./schedulers/ingestionScheduler.js";
import { startNotificationScheduler } from "./schedulers/notificationScheduler.js";

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });
await registerRoutes(app);

startIngestionScheduler();
startNotificationScheduler();

app.listen({ port: Number(process.env.PORT || 4000), host: "0.0.0.0" });
