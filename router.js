let express = require("express");
const userController = require("./controllers/userController");
const postController = require("./controllers/postController");
const followController = require("./controllers/followController");
const commentController = require("./controllers/commentController");
const multer = require("multer");
const router = express.Router();

// Multer setup for image uploads
const storage = multer.memoryStorage();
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

router.get("/", userController.home);
router.post("/register", userController.register);
router.post("/login", userController.login);

// post route
router.get(
  "/create-post",
  userController.checkLogin,
  postController.viewCreatePost
);

router.post(
  "/create-post",
  userController.checkLogin,
  upload.single('image'),
  postController.createPost
);

router.get("/post/:id", postController.viewSinglePost);

router.get(
  "/profile/:username",
  userController.checkUserExists,
  followController.checkFollow,
  userController.viewProfile
);

router.get(
  "/profile/:username/edit",
  userController.checkLogin,
  userController.viewEditProfile
);

router.post(
  "/profile/:username/edit",
  userController.checkLogin,
  upload.single('avatar'),
  userController.updateProfile
);

router.get(
  "/post/:id/edit",
  userController.checkLogin,
  postController.viewEditPost
);

router.post("/post/:id/edit", userController.checkLogin, upload.single('image'), postController.edit);
router.post(
  "/post/:id/delete",
  userController.checkLogin,
  postController.delete
);

router.post("/search", postController.search);

router.post("/logout", userController.logout);

router.post(
  "/follow/:username",
  userController.checkLogin,
  followController.follow
);

router.post(
  "/unfollow/:username",
  userController.checkLogin,
  followController.unfollow
);

router.get(
  "/profile/:username/followers",
  userController.checkUserExists,
  followController.checkFollow,
  followController.profileFollowers
);

router.get(
  "/profile/:username/following",
  userController.checkUserExists,
  followController.checkFollow,
  followController.profileFollowing
);

router.post("/doesUsernameExist", userController.doesUsernameExist);
router.post("/doesEmailExist", userController.doesEmailExist);

// comment routes
router.post(
  "/post/:id/comment",
  userController.checkLogin,
  commentController.createComment
);

router.post(
  "/comment/:id/edit",
  userController.checkLogin,
  commentController.editComment
);

router.post(
  "/comment/:id/delete",
  userController.checkLogin,
  commentController.deleteComment
);

module.exports = router;
