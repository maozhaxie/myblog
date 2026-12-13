const articleDate = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function ArticleDate({ value }: { value: number | null }) {
  if (value === null) return null;

  const date = new Date(value);

  return <time dateTime={date.toISOString()}>{articleDate.format(date).replaceAll("/", ".")}</time>;
}
