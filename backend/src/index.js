const express = require("express");
const cors = require("cors");
const routes = require("./routes/index");
const errorMiddleware = require("./middleware/error-middleware");
const logMiddleware = require("./middleware/log-middleware");

const app = express();

// Bật nếu chạy sau Nginx / Cloudflare / load balancer
// app.set("trust proxy", 1);

app.use(cors());

app.use(express.json());

app.use(logMiddleware);

// Gắn toàn bộ route tập trung dưới /api
app.use("/api", routes);

// Global error middleware
app.use(errorMiddleware);

module.exports = app;
