const { ObjectId } = require("mongodb");
const sanitizeHTML = require("sanitize-html");

const commentsCollection = require("../db").collection("comments");

let Comment = function (data, userid) {
  this.data = data;
  this.errors = [];
  this.userid = userid;
};

Comment.prototype.validate = function () {
  this.data = {
    body: sanitizeHTML(this.data.body.trim(), {
      allowedTags: [],
      allowedAttributes: {},
    }),
    author: new ObjectId(this.userid),
    postId: new ObjectId(this.data.postId),
    createDate: new Date(),
  };

  if (this.data.body == "" || this.data.body.length < 1) {
    this.errors.push("Та сэтгэгдлээ оруулна уу");
  }
};

Comment.prototype.create = function () {
  return new Promise((resolve, reject) => {
    this.validate();
    if (this.errors.length) {
      reject(this.errors);
    } else {
      commentsCollection
        .insertOne(this.data)
        .then((info) => {
          resolve(info.insertedId);
        })
        .catch(() => {
          this.errors.push("Алдаа гарлаа. Дахин оролдоно уу");
          reject(this.errors);
        });
    }
  });
};

Comment.prototype.update = function (id) {
  return new Promise((resolve, reject) => {
    this.validate();
    if (this.errors.length) {
      reject(this.errors);
    } else {
      commentsCollection
        .updateOne(
          { _id: new ObjectId(id) },
          { $set: { body: this.data.body } }
        )
        .then(() => {
          resolve("success");
        })
        .catch((err) => {
          this.errors.push("Алдаа гарлаа. Дахин оролдоно уу: " + err);
          reject(this.errors);
        });
    }
  });
};

Comment.delete = function (commentId, currentUserId) {
  return new Promise(async (resolve, reject) => {
    try {
      let comment = await Comment.findSingleCommentById(commentId);
      if (comment.author._id.toString() === new Object(currentUserId).toString()) {
        await commentsCollection.deleteOne({ _id: new ObjectId(commentId) });
        resolve();
      } else {
        reject("You can only delete your own comments");
      }
    } catch (err) {
      reject(err);
    }
  });
};

Comment.findSingleCommentById = async function (id) {
  return new Promise(async (resolve, reject) => {
    let comments = await Comment.getCommentWithAuthorQuery([
      { $match: { _id: new ObjectId(id) } },
    ]);

    if (comments.length) {
      resolve(comments[0]);
    } else {
      reject("Comment not found");
    }
  });
};

Comment.getCommentWithAuthorQuery = function (operations, sortOperations = []) {
  return new Promise(async (resolve, reject) => {
    let aggOperations = operations
      .concat([
        {
          $lookup: {
            from: "users",
            localField: "author",
            foreignField: "_id",
            as: "authorDocument",
          },
        },
        {
          $project: {
            body: 1,
            createDate: 1,
            postId: 1,
            author: { $arrayElemAt: ["$authorDocument", 0] },
          },
        },
      ])
      .concat(sortOperations);

    let comments = await commentsCollection.aggregate(aggOperations).toArray();
    if (comments.length) {
      resolve(comments);
    } else {
      resolve([]);
    }
  });
};

Comment.findCommentsByPostId = async function (postId) {
  return Comment.getCommentWithAuthorQuery([
    { $match: { postId: new ObjectId(postId) } },
    { $sort: { createDate: 1 } },
  ]);
};

module.exports = Comment;
