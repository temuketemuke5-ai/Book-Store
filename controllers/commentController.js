const Comment = require("../models/Comment");

exports.createComment = (req, res) => {
  let commentData = req.body;
  commentData.postId = req.params.id;
  let comment = new Comment(commentData, req.session.user._id);
  comment
    .create()
    .then((newCommentId) => {
      req.flash("success", "Сэтгэгдэл амжилттай нэмэгдлээ!");
      req.session.save(() => {
        res.redirect(`/post/${req.params.id}`);
      });
    })
    .catch((errors) => {
      req.flash("errors", errors);
      req.session.save(() => {
        res.redirect(`/post/${req.params.id}`);
      });
    });
};

exports.editComment = (req, res) => {
  let commentData = req.body;
  let comment = new Comment(commentData, req.session.user._id);
  comment
    .update(req.params.id)
    .then((status) => {
      if (status == "success") {
        req.flash("success", "Сэтгэгдэл амжилттай шинэчлэгдлээ");
        req.session.save(() => {
          const redirectTo = req.body.postId ? `/post/${req.body.postId}` : 'back';
          res.redirect(redirectTo);
        });
      } else {
        req.flash("errors", comment.errors);
        req.session.save(() => {
          const redirectTo = req.body.postId ? `/post/${req.body.postId}` : 'back';
          res.redirect(redirectTo);
        });
      }
    })
    .catch((errors) => {
      req.flash("errors", errors);
      req.session.save(() => {
        const redirectTo = req.body.postId ? `/post/${req.body.postId}` : 'back';
        res.redirect(redirectTo);
      });
    });
};

exports.deleteComment = (req, res) => {
  Comment.delete(req.params.id, req.session.user._id)
    .then(() => {
      req.flash("success", "Сэтгэгдэл амжилттай устгалаа");
      req.session.save(() => {
        const redirectTo = req.body.postId ? `/post/${req.body.postId}` : 'back';
        res.redirect(redirectTo);
      });
    })
    .catch((err) => {
      req.flash("errors", err);
      req.session.save(() => {
        const redirectTo = req.body.postId ? `/post/${req.body.postId}` : 'back';
        res.redirect(redirectTo);
      });
    });
};
