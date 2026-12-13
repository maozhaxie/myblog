type SiteLink = {
  name: string;
  href: string;
};

export const siteConfig = {
  name: "智能博客",
  author: "博客作者",
  bio: "这里用来记录学习、工作和生活里的思考。\n\n我会把值得回顾的经验整理成文章，也会写下还在摸索的问题。",
  avatar: null as string | null,
  links: [] as SiteLink[],
  description: "智能博客，收录作者关于学习、工作和生活的文章与笔记。",
};
