const app = require("../app");
const Follow = require("../models/Follow");
const Post = require("../models/Post");

exports.follow = function (req, res) {
  let follow = new Follow(req.params.username, req.session.user._id);
  follow
    .create()
    .then(() => {
      req.flash("success", `Та ${req.params.username} -г дагалаа `);
      req.session.save(() => res.redirect(`/profile/${req.params.username}`));
    })
    .catch(() => {
      req.flash("errors", "Алдаа гарлаа, дахин оролдоно уу");
      req.session.save(() => res.redirect(`/profile/${req.params.username}`));
    });
};

exports.unfollow = function (req, res) {
  if (req.isFollowing === false) {
    req.flash(
      "errors",
      "Та энэ хэрэглэгчийг дагаагүй тул unfollow хийх боломжгүй байна"
    );
    req.session.save(() => res.redirect(`/profile/${req.params.username}`));
    return;
  }

  let follow = new Follow(req.params.username, req.session.user._id);
  follow
    .delete()
    .then(() => {
      req.flash("success", `Та ${req.params.username} -г дагахаа больлоо `);
      req.session.save(() => res.redirect(`/profile/${req.params.username}`));
    })
    .catch(() => {
      req.flash("errors", "Алдаа гарлаа, дахин оролдоно уу");
      req.session.save(() => res.redirect(`/profile/${req.params.username}`));
    });
};

exports.checkFollow = async function (req, res, next) {
  req.isFollowing = false;
  if (req.session.user) {
    try {
      req.isFollowing = await Follow.isUserFollowing(
        req.profileUser._id,
        req.session.user._id
      );
      console.log("🚀 ~ req.isFollowing :", req.isFollowing);
    } catch {
      req.isFollowing = false;
    }
  }

  let postCountPromise = Post.countPostsByAuthorId(req.profileUser._id);
  let followerCountPromise = Follow.countFollowersByUserId(req.profileUser._id);
  let followingCountPromise = Follow.countFollowingByUserId(
    req.profileUser._id
  );

  let results = await Promise.all([
    postCountPromise,
    followerCountPromise,
    followingCountPromise,
  ]);

  req.postCount = results[0];
  req.followerCount = results[1];
  req.followingCount = results[2];

  next();
};

exports.profileFollowers = async function (req, res) {
  Follow.findFollowersByUserId(req.profileUser._id)
    .then(function (followers) {
      res.render("profile-followers", {
        postCount: req.postCount,
        followerCount: req.followerCount,
        followingCount: req.followingCount,
        currentPage: "followers",
        isFollowing: req.isFollowing,
        followers: followers,
        profileUser: req.profileUser,
        profileUsername: req.profileUser.username,
      });
    })
    .catch(function () {
      res.render("404");
    });
};

exports.profileFollowing = async function (req, res) {
  Follow.findFollowingByUserId(req.profileUser._id)
    .then(function (following) {
      res.render("profile-following", {
        postCount: req.postCount,
        followerCount: req.followerCount,
        followingCount: req.followingCount,
        currentPage: "following",
        isFollowing: req.isFollowing,
        following: following,
        profileUser: req.profileUser,
        profileUsername: req.profileUser.username,
      });
    })
    .catch(function () {
      res.render("404");
    });
};
