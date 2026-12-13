import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import "./markdown.css";

type MarkdownProps = {
  source: string;
};

function transformUrl(url: string, key: string) {
  if (key === "src") {
    try {
      const { protocol, hostname } = new URL(url);
      return hostname && (protocol === "https:" || protocol === "http:") ? url : "";
    } catch {
      return "";
    }
  }

  return defaultUrlTransform(url);
}

export function Markdown({ source }: MarkdownProps) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        urlTransform={transformUrl}
        components={{
          img({ src, alt, title }) {
            if (!src) return null;

            // External article images keep their original source.
            // eslint-disable-next-line @next/next/no-img-element
            return <img src={src} alt={alt ?? ""} title={title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />;
          },
          a({ href, children, title }) {
            return href ? <a href={href} title={title}>{children}</a> : <>{children}</>;
          },
          table({ children }) {
            return (
              <div className="markdown-table" role="region" aria-label="文章表格" tabIndex={0}>
                <table>{children}</table>
              </div>
            );
          },
          pre({ children }) {
            return <pre tabIndex={0}>{children}</pre>;
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
