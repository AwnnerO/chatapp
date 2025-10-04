import dotenv from "dotenv";
dotenv.config();

import { createHttpServer } from "./http/httpServer.js";
import { Master } from "./master.js";

await createHttpServer();
Master();
