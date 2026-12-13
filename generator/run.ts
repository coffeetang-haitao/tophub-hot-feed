import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { route } from '../lib/routes/tophub/hot';
import { renderRss } from './render-rss';

const days = process.argv[2] ?? '1';
const outDir = process.env.OUT_DIR ?? 'public';

// 构造最小可用的 Hono Context 替身，只实现路由用到的 req.param
// days=1 时传 undefined，等价于访问 /tophub/hot（走默认值）
const ctx = {
    req: {
        param: (name: string) => (name === 'days' ? (days === '1' ? undefined : days) : undefined),
        query: () => undefined,
    },
} as any;

const data = (await route.handler(ctx)) as any;

if (!data || !Array.isArray(data.item) || data.item.length === 0) {
    throw new Error('handler 没有返回合法的条目数据');
}

const xml = renderRss(data);

await mkdir(outDir, { recursive: true });
const file = resolve(outDir, `tophub-hot-${days}.xml`);
await writeFile(file, xml, 'utf8');

console.log(`[generate] days=${days} items=${data.item.length} bytes=${Buffer.byteLength(xml)} -> ${file}`);
console.log(`[generate] feed title: ${data.title}`);
console.log(`[generate] 1st item: ${data.item[0].title}`);
