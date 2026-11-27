import assert from "node:assert/strict";
import test from "node:test";
import { sortBlogsNewestFirst } from "../src/utils/blogSorting.js";

test("sortBlogsNewestFirst puts the latest dated blog first", () => {
  const blogs = [
    { slug: "older", date: "August 10, 2026" },
    { slug: "newest", publishedAt: "2026-11-27T10:00:00Z" },
    { slug: "newer", createdAt: "2026-09-01T10:00:00Z" },
    { slug: "undated", date: "" },
  ];

  assert.deepEqual(
    sortBlogsNewestFirst(blogs).map((blog) => blog.slug),
    ["newest", "newer", "older", "undated"],
  );
  assert.equal(blogs[0].slug, "older");
});
