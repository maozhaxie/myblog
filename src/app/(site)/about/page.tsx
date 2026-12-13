import type { Metadata } from "next";
import { AuthorAvatar } from "@/components/site/author-profile";
import { siteConfig } from "../../../../site.config";

export const metadata: Metadata = {
  title: "关于我",
  description: siteConfig.bio.trim().replace(/\s+/g, " ").slice(0, 160) || siteConfig.description,
};

export default function AboutPage() {
  return (
    <article className="site-reading site-about">
      <header className="site-about__header">
        <h1>关于我</h1>
      </header>
      <div className="site-about__author">
        <AuthorAvatar />
        <h2>{siteConfig.author}</h2>
      </div>
      {siteConfig.bio && <p className="site-about__bio">{siteConfig.bio}</p>}
      {siteConfig.links.length > 0 && (
        <ul className="site-about__links" aria-label="对外链接">
          {siteConfig.links.map(({ name, href }) => (
            <li key={href}><a className="site-text-link" href={href}>{name}</a></li>
          ))}
        </ul>
      )}
    </article>
  );
}
