const escapeXml = (text = '') =>
    text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

const toRfc822 = (value: unknown) => {
    if (value === undefined || value === null) {
        return undefined;
    }
    if (value instanceof Date) {
        return value.toUTCString();
    }
    if (typeof value === 'number') {
        return new Date(value).toUTCString();
    }
    if (typeof value === 'string') {
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? value : parsed.toUTCString();
    }
    // 真实 RSSHub 中 pubDate 为 Temporal.Instant
    return String(value);
};

/** 把路由 handler 返回的 Data 渲染成 RSS 2.0，用于本地验证输出结果 */
export const renderRss = (data: any) => {
    const items = (data.item ?? [])
        .map((item: any) => {
            const categories = (Array.isArray(item.category) ? item.category : item.category ? [item.category] : [])
                .map((category: string) => `      <category>${escapeXml(category)}</category>`)
                .join('\n');

            const author = typeof item.author === 'string' && item.author ? `      <author>${escapeXml(item.author)}</author>\n` : '';

            return [
                '    <item>',
                `      <title>${escapeXml(item.title)}</title>`,
                item.link ? `      <link>${escapeXml(item.link)}</link>` : '',
                item.guid ? `      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>` : '',
                item.description ? `      <description><![CDATA[${item.description}]]></description>` : '',
                toRfc822(item.pubDate) ? `      <pubDate>${toRfc822(item.pubDate)}</pubDate>` : '',
                author,
                categories,
                item.image ? `      <enclosure url="${escapeXml(item.image)}" type="image/jpeg" />` : '',
                '    </item>',
            ]
                .filter(Boolean)
                .join('\n');
        })
        .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(data.title)}</title>
    <link>${escapeXml(data.link ?? '')}</link>
    <description>${escapeXml(data.description ?? '')}</description>
${data.image ? `    <image><url>${escapeXml(data.image)}</url><title>${escapeXml(data.title)}</title><link>${escapeXml(data.link ?? '')}</link></image>` : ''}
${items}
  </channel>
</rss>
`;
};
