import "dotenv/config";
import express from "express";
import { clerkMiddleware } from "@clerk/express";
import foldersRoute from "./routes/folders.js";
import imagesRoutes from "./routes/images.js";
import userRoutes from "./routes/users.js";

import cors from "cors";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./middlewares/errorHandlerMiddleware.js";

const PORT = process.env.PORT || 8000;
// rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Limit each IP to 100 requests per `window`
  message: "Too many requests from this IP, please try again after 15 minutes",
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// initialize express app
const app = express();
const origins = ["http://localhost:5173", "https://imagesh.netlify.app"];
// cors
app.use(
  cors({
    origin: origins, // your frontend origins
    allowedHeaders: ["Authorization", "Content-Type"],
    credentials: true,
  }),
);
// Clerk middleware to handle authentication and user management
app.use(
  clerkMiddleware({
    authorizedParties: origins,
    clockSkewInMs: 120000, // tolerate 60 seconds of clock drift
  }),
);

// users webhook
app.use("/webhooks/clerk", userRoutes);

// body parser middleware to parse JSON request bodies
app.use(express.json({ limit: "50mb" }));
// rate limit
app.use(limiter);

// folders routes
app.use("/api/folders", foldersRoute);
// images routes
app.use("/api/images", imagesRoutes);

// 3. Catch-All for Missing/404 Routes (Optional but recommended)
app.use((req, res, next) => {
  res.status(404).json({ error: "Route not found" });
});

// 4. Global Error Handler (MUST BE THE VERY LAST MIDDLEWARE)
app.use(errorHandler);

// ✅ Export for Vercel — NOT module.exports

// ✅ Export for Vercel — NOT module.exports
export default app;

// initialize server
// Keep listen() for local dev only
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}
