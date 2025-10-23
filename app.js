let express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("./middleware/flash");
const markdown = require("marked");
const sanitizeHTML = require("sanitize-html");
const multer = require("multer");
let app = express();

let sessionOptions = session({
  secret: "javascript",
  store: MongoStore.create({
    mongoUrl: process.env.CONNECTION_STRING,
    dbName: "MySocialApp",
    collectionName: "sessions",
  }),
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 60000 * 60 * 24, httpOnly: true, sameSite: "strict" },
});

app.use(sessionOptions);

app.use(flash());

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

let router = require("./router.js");
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.set("views", "./views");
app.set("view engine", "ejs");
app.use(express.static("public"));

// Энэ хэсэг router холбох мөрийн заавал дээр байх ёстой
app.use(function (req, res, next) {
  res.locals.filterUserHTML = function (content) {
    return sanitizeHTML(markdown.parse(content), {
      allowedTags: ["p", "strong", "a", "ul", "li"],
      allowedAttributes: {},
    });
  };
  res.locals.errors = req.flash("errors");
  res.locals.success = req.flash("success");

  res.locals.user = req.session.user;
  next();
});

app.use("/", router);

const server = require("http").createServer(app);
const io = require("socket.io")(server);

// express session-ийг socket.io дээр ашиглах middleware үүсгэж байна
io.use(function (socket, next) {
  sessionOptions(socket.request, socket.request.res || {}, next);
});

io.on("connection", (socket) => {
  if (socket.request.session.user) {
    let user = socket.request.session.user;
    // Өөрт нь нэрийг нь хэлж өгнө
    socket.emit("welcome", { username: user.username });
    console.log(user.username + " хэрэглэгч холбогдлоо...");

    socket.on("chatMessageFromBrowser", (data) => {
      console.log(data.message);
      socket.broadcast.emit("chatMessageFromServer", {
        message: sanitizeHTML(data.message, {
          allowedTags: [],
          allowedAttributes: {},
        }),
        username: user.username,
      });
    });
  }
});

module.exports = server;
