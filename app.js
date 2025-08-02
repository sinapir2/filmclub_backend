const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const logger = require("morgan");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const database = require("./database/connection");
const compression = require('compression');

const indexRouter = require("./routes/index");
const usersRouter = require("./routes/users");
const watchlistRouter = require("./routes/watchlist");
const boxofficeRouter = require("./routes/boxoffice");
const analyticsRouter = require("./routes/Analytics");
const adminRouter = require("./routes/Administratice");
const postsRouter = require("./routes/posts");
const reportsRouter = require("./routes/reports");
const pushRouter = require("./routes/push");
const downloadRouter = require("./routes/download");
const imdbRouter = require("./routes/imdb");
const throttle = require("./database/throttle");
const CacheControl = require("./middlewares/CacheControl");
const app = express();

dotenv.config();

app.use(helmet());
app.use(compression());
app.use(cors());
app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/public/images/posts', CacheControl, express.static(path.join(__dirname, "public/images/posts")));
app.use('/public/images/avatars', express.static(path.join(__dirname, "public/images/avatars")));
app.use('/public/images/headers', express.static(path.join(__dirname, "public/images/headers")));
app.use(throttle);
app.use("/", indexRouter);
app.use("/users", usersRouter);
app.use("/users", usersRouter);
app.use("/watchlist", watchlistRouter);
app.use("/boxoffice", boxofficeRouter);
app.use("/analytics", analyticsRouter);
app.use("/administrator", adminRouter);
app.use("/posts", postsRouter);
app.use("/reports", reportsRouter);
app.use("/push", pushRouter);
app.use("/download", downloadRouter);
app.use("/imdb", imdbRouter);

app.listen(7000);

module.exports = app;
