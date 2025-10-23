const { ObjectId } = require("mongodb");
const sanitizeHTML = require("sanitize-html");

const followsCollection = require("../db").collection("follows");
const postsCollection = require("../db").collection("posts");
let Post = function (data, userid) {
  this.data = data;
  this.errors = [];
  this.userid = userid;
};

Post.findSinglePostById = async function (id) {
  return new Promise(async (resolve, reject) => {
    let posts = await Post.getPostWithAuthorQuery([
      { $match: { _id: new ObjectId(id) } },
    ]);

    if (posts.length) {
      resolve(posts[0]);
    } else {
      reject("Post not found");
    }
  });
};

Post.getPostWithAuthorQuery = function (operations, sortOperations = []) {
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
            title: 1,
            body: 1,
            image: 1,
            manufacturingDate: 1,
            publishYear: 1,
            price: 1,
            phone: 1,
            assessment: 1,
            rating: 1,
            directorName: 1,
            bookAuthor: 1,
            isbn: 1,
            havtas: 1,
            pages: 1,
            condition: 1,
            size: 1,
            createDate: 1,
            author: {
              $let: {
                vars: {
                  authorDoc: { $arrayElemAt: ["$authorDocument", 0] }
                },
                in: {
                  _id: "$$authorDoc._id",
                  username: "$$authorDoc.username",
                  email: "$$authorDoc.email",
                  avatar: "$$authorDoc.avatar"
                }
              }
            }
          },
        },
      ])
      .concat(sortOperations);

    let posts = await postsCollection.aggregate(aggOperations).toArray();
    if (posts.length) {
      resolve(posts);
    } else {
      resolve([]);
    }
  });
};

Post.findPostsByAuthorId = async function (authorId) {
  return Post.getPostWithAuthorQuery([
    { $match: { author: new ObjectId(authorId) } },
    { $sort: { createDate: -1 } },
  ]);
};

Post.prototype.validate = function () {
  console.log("🚀 ~ this.userid:", this.userid);
  this.data = {
    title: sanitizeHTML(this.data.title.trim(), {
      allowedTags: [],
      allowedAttributes: {},
    }),
    body: sanitizeHTML(this.data.body.trim(), {
      allowedTags: [],
      allowedAttributes: {},
    }),
    image: this.data.image || null,
    // Accept either publishYear (from date input) or manufacturingDate (legacy)
    manufacturingDate: this.data.publishYear
      ? new Date(this.data.publishYear)
      : this.data.manufacturingDate
      ? new Date(this.data.manufacturingDate)
      : null,
    publishYear: this.data.publishYear || null,
    price: this.data.price ? parseFloat(this.data.price) : null,
    // rating can come from 'rating' (new) or 'assessment' (legacy)
    assessment:
      typeof this.data.rating !== 'undefined'
        ? parseInt(this.data.rating)
        : parseInt(this.data.assessment) || null,
    rating: this.data.rating ? parseInt(this.data.rating) : (this.data.assessment ? parseInt(this.data.assessment) : null),
    directorName: this.data.directorName
      ? sanitizeHTML(this.data.directorName.trim(), { allowedTags: [], allowedAttributes: {} })
      : null,
    bookAuthor: this.data.bookAuthor
      ? sanitizeHTML(this.data.bookAuthor.trim(), { allowedTags: [], allowedAttributes: {} })
      : null,
    isbn: this.data.isbn ? sanitizeHTML(this.data.isbn.trim(), { allowedTags: [], allowedAttributes: {} }) : null,
    havtas: this.data.havtas ? this.data.havtas : null,
    pages: this.data.pages ? parseInt(this.data.pages) : null,
    condition: this.data.condition ? this.data.condition : null,
    size: this.data.size ? sanitizeHTML(this.data.size.trim(), { allowedTags: [], allowedAttributes: {} }) : null,
    phone: this.data.phone ? sanitizeHTML(this.data.phone.trim(), { allowedTags: [], allowedAttributes: {} }) : null,
    author: new ObjectId(this.userid),
    createDate: new Date(),
  };

  if (this.data.title == "" || this.data.title.length < 2) {
    this.errors.push("Та гарчиг оруулна уу");
  }
  if (this.data.body == "" || this.data.body.length < 2) {
    this.errors.push("Та бичлэгийн агуулгаа оруулна уу");
  }
  // Validate publish/manufacture year
  if (!this.data.manufacturingDate || isNaN(this.data.manufacturingDate.getTime())) {
    this.errors.push("Та хэвлэгдсэн огноо оруулна уу");
  }
  // Price is optional now (if your forms don't send it). Uncomment to require it.
  // if (!this.data.price || this.data.price <= 0) {
  //   this.errors.push("Та зөв үнийн дүнг оруулна уу");
  // }
  // rating/assessment validation
  if (!this.data.assessment || this.data.assessment < 1 || this.data.assessment > 5) {
    this.errors.push("Та үнэлгээг 1-5 одны хооронд сонгоно уу");
  }
  // Require author (bookAuthor)
  if (!this.data.bookAuthor || this.data.bookAuthor.length < 2) {
    this.errors.push("Та зохиолчийн нэрийг оруулна уу");
  }
  // Image is optional, no validation required
};

Post.prototype.create = function () {
  return new Promise((resolve, reject) => {
    this.validate();
    if (this.errors.length) {
      reject(this.errors);
    } else {
      postsCollection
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

Post.prototype.update = function (id) {
  return new Promise((resolve, reject) => {
    this.validate();
    if (this.errors.length) {
      reject(this.errors);
    } else {
      postsCollection
        .updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              title: this.data.title,
              body: this.data.body,
              image: this.data.image,
              manufacturingDate: this.data.manufacturingDate,
              publishYear: this.data.publishYear,
              price: this.data.price,
              assessment: this.data.assessment,
              rating: this.data.rating,
              directorName: this.data.directorName,
              bookAuthor: this.data.bookAuthor,
              isbn: this.data.isbn,
              havtas: this.data.havtas,
              pages: this.data.pages,
              condition: this.data.condition,
              size: this.data.size,
              phone: this.data.phone,
            },
          }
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

Post.delete = function (postId, currentUserId) {
  return new Promise(async (resolve, reject) => {
    try {
      let post = await Post.findSinglePostById(postId);
      if (post.author._id.toString() === new Object(currentUserId).toString()) {
        await postsCollection.deleteOne({ _id: new ObjectId(postId) });
        resolve();
      }
    } catch (err) {
      reject(err);
    }
  });
};

Post.search = function (searchTerm) {
  return new Promise(async (resolve, reject) => {
    if (typeof searchTerm == "string") {
      try {
        let posts = await Post.getPostWithAuthorQuery(
          [
            {
              $match: {
                $text: { $search: searchTerm },
              },
            },
          ],
          [{ $sort: { score: { $meta: "textScore" } } }]
        );
        resolve(posts);
      } catch (err1) {
        console.log("err1" + err1);
        resolve([]);
      }
    } else {
      reject("Invalid search term");
    }
  });
};

Post.countPostsByAuthorId = function (authorId) {
  return new Promise(async (resolve, reject) => {
    try {
      let postCount = await postsCollection.countDocuments({
        author: authorId,
      });
      resolve(postCount);
    } catch (err) {
      resolve(0);
    }
  });
};

Post.getFeed = async function (userid) {
  let followedUsers = await followsCollection
    .find({ authorId: new ObjectId(userid) })
    .toArray();
  console.log("🚀 ~ followedUsers:", followedUsers);

  followedUsers = followedUsers.map(function (followDoc) {
    return followDoc.followedId;
  });
  console.log("🚀 ~ followedUsers:", followedUsers);

  // Include the user's own posts in the feed
  followedUsers.push(new ObjectId(userid));

  // тэгээд тэр id уудын бүх постуудыг харуулна
  return Post.getPostWithAuthorQuery([
    { $match: { author: { $in: followedUsers } } },
    { $sort: { createDate: -1 } },
  ]);
};

Post.getRecentPosts = function (limit = 10) {
  return Post.getPostWithAuthorQuery([
    { $sort: { createDate: -1 } },
    { $limit: limit }
  ]);
};

module.exports = Post;
