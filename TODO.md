# TODO: Modify Create Post Page for Book Info

## Tasks to Complete

- [x] Update views/create-post.ejs: Add form fields for manufacturing date (date input), price (number input), assessment (select dropdown 1-5 stars), director name (text input).
- [x] Update models/Post.js: Include new fields in data object, add sanitization, validation (e.g., price > 0, assessment 1-5, director name required), update MongoDB aggregation projection to include new fields.
- [x] Update views/edit-post.ejs: Add the same new form fields for editing posts.
- [x] Update views/single-post.ejs: Display the new fields (manufacturing date, price, assessment, director name) in the post view.

## Followup Steps
- [x] Test form submission to ensure new fields are saved correctly.
- [x] Verify validation works (required fields, data types).
- [x] Check display in single post and edit post pages.
