import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "../../../site.config";

export function AuthorAvatar() {
  if (siteConfig.avatar) {
    return <Image className="site-avatar" alt="" src={siteConfig.avatar} width={72} height={72} unoptimized />;
  }

  return <div className="site-avatar site-avatar--monogram" aria-hidden="true">{Array.from(siteConfig.author.trim())[0] ?? "博"}</div>;
}

export function AuthorProfile() {
  return (
    <aside className="site-profile" aria-label="博主简介">
      <div className="site-profile__identity">
        <AuthorAvatar />
        <p className="site-profile__name">{siteConfig.author}</p>
      </div>
      {siteConfig.bio && <p className="site-profile__bio">{siteConfig.bio}</p>}
      <Link className="site-text-link" href="/about">关于我</Link>
    </aside>
  );
}
