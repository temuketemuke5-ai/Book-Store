const Post = require("../models/Post");
let User = require("../models/User");

exports.checkLogin = function (req, res, next) {
  if (req.session.user) {
    next();
  } else {
    req.flash("errors", "Та нэвтэрсэн байх шаардлагатай");
    req.session.save(function () {
      res.redirect("/");
    });
  }
};

exports.logout = function (req, res) {
  req.session.destroy(function () {
    res.redirect("/");
  });
};

exports.home = async function (req, res) {
  if (req.session.user) {
    let posts = await Post.getFeed(req.session.user._id);
    console.log("🚀 ~ posts:", posts);

    res.render("home-dashboard", { posts });
    return;
  } else {
    res.render("home-guest");
  }
};

exports.login = function (req, res) {
  let user = new User(req.body);
  user
    .login()
    .then(function (result) {
      req.session.user = { 
        username: user.data.username, 
        _id: user._id,
        avatar: result.avatar
      };
      req.session.save(function () {
        res.redirect("/");
      });
    })
    .catch(function (err) {
      req.flash("errors", err);
      res.redirect("/");
    });
};

exports.register = function (req, res) {
  let user = new User(req.body);
  user
    .register()
    .then((result) => {
      req.session.user = { 
        username: user.data.username, 
        _id: user._id,
        avatar: result.avatar 
      };
      req.session.save(function () {
        res.redirect("/");
      });
    })
    .catch((errors) => {
      console.log("🚀 ~ errors:", errors);
      req.flash("errors", errors);
      req.session.save(function () {
        res.redirect("/");
      });
    });
};

exports.checkUserExists = function (req, res, next) {
  User.findByUsername(req.params.username)
    .then(function (userDocument) {
      // viewProfile руу дамжуулж өгнө
      req.profileUser = userDocument;
      next();
    })
    .catch(function () {
      res.render("404");
    });
};

exports.viewProfile = async function (req, res) {
  Post.findPostsByAuthorId(req.profileUser._id)
    .then(function (posts) {
      res.render("profile-posts", {
        currentPage: "posts",
        postCount: req.postCount,
        followerCount: req.followerCount,
        followingCount: req.followingCount,
        isFollowing: req.isFollowing,
        posts: posts,
        profileUser: req.profileUser,
        profileUsername: req.profileUser.username,
      });
    })
    .catch(function () {
      res.render("404");
    });
};

exports.viewEditProfile = async function (req, res) {
  try {
    // Only allow editing your own profile
    if (req.params.username !== req.session.user.username) {
      req.flash("errors", "You can only edit your own profile");
      req.session.save(() => res.redirect("/"));
      return;
    }
    const user = await User.findByUsername(req.session.user.username);
    res.render("edit-profile", { user });
  } catch (e) {
    res.render("404");
  }
};

exports.updateProfile = async function (req, res) {
  // ensure user is editing own profile
  if (!req.session.user || req.session.user.username !== req.params.username) {
    req.flash('errors', 'Та өөрийн профайлыг шинэчлэх эрхгүй байна');
    req.session.save(() => res.redirect(`/profile/${req.params.username}`));
    return;
  }
  try {
    // update user document in DB
    const updateData = {};
    if (req.body.email) updateData.email = req.body.email;
    if (req.body.phone) updateData.phone = req.body.phone;
    if (req.file) {
      try {
        // Setup required modules
        const sharp = require('sharp');
        const path = require('path');
        const fs = require('fs').promises;
        
        // Create a unique filename
        const ext = path.extname(req.file.originalname);
        const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}${ext}`;
        const relativePath = `/uploads/${filename}`;
        const absolutePath = path.join(__dirname, '..', 'public', 'uploads', filename);
        
        // Ensure uploads directory exists
        const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
        await fs.mkdir(uploadsDir, { recursive: true });
        
        // Process and save the image
        await sharp(req.file.buffer)
          .resize(400, 400, {
            fit: 'cover',
            position: 'center'
          })
          .jpeg({ quality: 90 })
          .toFile(absolutePath);
        
        console.log('Avatar saved successfully:', absolutePath);

        // Update the avatar path in the database
        updateData.avatar = relativePath;
        console.log('Image saved successfully at:', relativePath);
      } catch (error) {
        console.error('Error processing image:', error);
        throw error;
      }
    }

    const usersCollection = require('../db').collection('users');
    const ObjectId = require('mongodb').ObjectId;
    await usersCollection.updateOne(
      { _id: new ObjectId(req.session.user._id) }, 
      { $set: updateData }
    );

    // Update the session
    req.session.user = {
      ...req.session.user,
      ...updateData
    };
    
    req.flash('success', 'Профайл амжилттай шинэчлэгдлээ');
    req.session.save(() => res.redirect(`/profile/${req.session.user.username}`));
  } catch (err) {
    console.error('Profile update error:', err);
    let errorMessage = 'Профайлыг шинэчлэх үед алдаа гарлаа';
    
    if (err.code === 'ENOENT') {
      errorMessage = 'Зураг хадгалахад алдаа гарлаа: Хавтас олдсонгүй';
      console.error('Upload directory error:', err);
    } else if (err.name === 'MongoError') {
      errorMessage = 'Өгөгдлийн сангийн алдаа гарлаа';
      console.error('Database error:', err);
    } else if (err.message.includes('sharp')) {
      errorMessage = 'Зураг боловсруулахад алдаа гарлаа';
      console.error('Image processing error:', err);
    }
    
    req.flash('errors', errorMessage);
    req.session.save(() => res.redirect(`/profile/${req.params.username}`));
  }
};

exports.doesUsernameExist = function (req, res) {
  User.findByUsername(req.body.username)
    .then(() => {
      res.json(true);
    })
    .catch(() => {
      res.json(false);
    });
};

exports.doesEmailExist = function (req, res) {
  User.doesEmailExist(req.body.email)
    .then(() => {
      res.json(true);
    })
    .catch(() => {
      res.json(false);
    });
};
