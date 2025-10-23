const e = require("connect-flash");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
exports.viewCreatePost = (req, res) => {
  res.render("create-post");
};

exports.createPost = async (req, res) => {
  try {
    let postData = req.body;
    
    if (req.file) {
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
        .resize(800, 600, { // Adjust size as needed
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ quality: 85 })
        .toFile(absolutePath);
      
      console.log('Post image saved successfully:', absolutePath);
      postData.image = relativePath;
    }
    
    let post = new Post(postData, req.session.user._id);
    const newPostId = await post.create();
    
    req.flash("success", "Бичлэг амжилттай үүслээ!");
    req.session.save(() => {
      res.redirect(`/post/${newPostId}`);
    });
  } catch (error) {
    console.error("Post creation error:", error);
    req.flash("errors", "Пост үүсгэхэд алдаа гарлаа");
    req.session.save(() => {
      res.redirect(`/create-post`);
    });
  }
};

exports.viewSinglePost = async (req, res) => {
  try {
    let post = await Post.findSinglePostById(req.params.id);
    let comments = await Comment.findCommentsByPostId(req.params.id);
    console.log("🚀 ~ post:", post);
    res.render("single-post", { post: post, comments: comments });
  } catch {
    res.status(404).render("404");
  }
};

exports.viewEditPost = async (req, res) => {
  try {
    let post = await Post.findSinglePostById(req.params.id);
    res.render("edit-post", { post: post });
  } catch {
    res.status(404).render("404");
  }
};

exports.edit = async (req, res) => {
  try {
    let postData = req.body;
    
    if (req.file) {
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
        .resize(800, 600, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ quality: 85 })
        .toFile(absolutePath);
      
      console.log('Post image updated successfully:', absolutePath);
      postData.image = relativePath;
    }
    
    let post = new Post(postData, req.session.user._id);
    const status = await post.update(req.params.id);
    
    if (status === "success") {
      console.log("success---");
      req.flash("success", "Бичлэг амжилттай шинэчлэгдлээ");
      req.session.save(() => {
        res.redirect(`/post/${req.params.id}`);
      });
    } else {
      console.log("errors---");
      req.flash("errors", post.errors);
      req.session.save(() => {
        res.redirect(`/post/${req.params.id}/edit`);
      });
    }
  } catch (error) {
    console.error("Post update error:", error);
    req.flash("errors", "Постыг шинэчлэхэд алдаа гарлаа");
    req.session.save(() => {
      res.redirect(`/post/${req.params.id}/edit`);
    });
  }
};

exports.delete = (req, res) => {
  Post.delete(req.params.id, req.session.user._id)
    .then(() => {
      req.flash("success", "Амжилттай устгалаа");
      req.session.save(() => {
        res.redirect(`/profile/${req.session.user.username}`);
      });
    })
    .catch((err) => {
      req.flash("errors", err);
      req.session.save(() => {
        res.redirect("/");
      });
    });
};

exports.search = (req, res) => {
  console.log("Хүсэлт ирлээ: ", req.body.searchTerm);
  Post.search(req.body.searchTerm)
    .then((posts) => {
      res.json(posts);
    })
    .catch((err) => {
      console.log("Хайлт хийхэд алдаа гарлаа: ", err);
      res
        .status(500)
        .json({ error: "Техникийн алдаа гарлаа. Дахин оролдоно уу." });
    });
};
