
import express from "express";
import cors from "cors";
import scoutRoutes from "./routes/scout.routes.js";

const app = express();

app.use(
    cors({
        origin: process.env.CLIENT_URL ?? "http://localhost:3000",
    })
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        message: "Talent Market Scout API is running",
    });
});

app.use("/api/scout", scoutRoutes);

// Centralized error handling.
app.use(
    (
        error: unknown,
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction
    ) => {
        console.error(error);

        res.status(500).json({
            error:
                error instanceof Error
                    ? error.message
                    : "Internal server error",
        });
    }
);

export default app;
