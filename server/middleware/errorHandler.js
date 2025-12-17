// server/middleware/errorHandler.js

/**
 * Global Error Handler Middleware
 */
export const errorHandler = (err, req, res, next) => {
    console.error("Unhandled Error:", err);

    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    // In production, don't expose stack traces
    const isProduction = process.env.NODE_ENV === "production";

    res.status(statusCode).json({
        success: false,
        message,
        ...(isProduction ? {} : { stack: err.stack }),
    });
};
