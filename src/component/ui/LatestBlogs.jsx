import React, { useEffect, useState } from "react";
import { blogs as staticBlogs } from "../../data/blogs";
import { getBlogsApi } from "../../api/blog.api";
import { resolveImageUrl } from "./BlogDetail";
import Hookheading from "../common/Hookheading";

export default function LatestBlogs() {
  const [blogList, setBlogList] = useState(staticBlogs);

  useEffect(() => {
    getBlogsApi()
      .then((res) => {
        const live = res?.data?.data?.blogs || res?.data?.blogs;
        if (Array.isArray(live) && live.length > 0) {
          setBlogList(live);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch live blogs for homepage, falling back:", err);
      });
  }, []);

  // Sort by latest date and get top 3
  const latestBlogs = [...blogList]
    .sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0))
    .slice(0, 3);

  return (
    <section className="bg-white py-10 md:py-14">
      <div className="max-w-[var(--container-width)] mx-auto px-4 sm:px-6 lg:px-16">
        <Hookheading text1="Latest " text2="Blog Updates" />

        {/* Blog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {latestBlogs.map((blog, index) => (
            <div
              key={blog.id || blog._id || blog.slug}
              className={`group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 ${
                index === 2 ? "hidden lg:block" : ""
              }`}
            >
              <div className="relative overflow-hidden aspect-[2000/840] bg-gray-200">
                <img
                  src={resolveImageUrl(blog.image)}
                  alt={blog.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 right-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-sm text-primary font-modelica text-[9px] font-semibold uppercase tracking-[0.12em] shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    {blog.category}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs text-gray-400 font-modelica mb-2">
                  {blog.date}
                </p>
                <h3 className="text-base font-bold text-gray-900 mb-2 font-tomato line-clamp-2">
                  {blog.title}
                </h3>
                <p className="text-sm text-gray-600 font-modelica line-clamp-2">
                  {blog.desc}
                </p>
                <div className="mt-4">
                  <Link
                    to={`/blog/${blog.slug}`}
                    className="inline-flex items-center text-sm font-semibold text-primary hover:text-hover transition-colors"
                  >
                    Read More →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* View All Button */}
        <div className="text-center mt-10">
          <a
            href="/blog"
            className="inline-block px-8 py-3 text-white font-modelica font-semibold rounded-lg transition-colors"
            style={{ backgroundColor: "#003873" }}
            onMouseEnter={(e) => (e.target.style.backgroundColor = "#002a5c")}
            onMouseLeave={(e) => (e.target.style.backgroundColor = "#003873")}
          >
            View All Blogs →
          </a>
        </div>
      </div>
    </section>
  );
}
