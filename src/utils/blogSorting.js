const getBlogTimestamp = (blog) => {
  const value = blog?.publishedAt || blog?.date || blog?.createdAt || blog?.updatedAt;
  const timestamp = value ? new Date(value).getTime() : 0;

  return Number.isNaN(timestamp) ? 0 : timestamp;
};

export const sortBlogsNewestFirst = (blogs = []) =>
  [...blogs].sort((a, b) => getBlogTimestamp(b) - getBlogTimestamp(a));
