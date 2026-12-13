import { readFile } from 'node:fs/promises';

// RSSHub 的 ofetch 默认由 header-generator 生成一整套 Chrome 请求头，
// 这里复刻其中的关键几项，保证站点看到的是一个普通浏览器请求。
const BROWSER_HEADERS: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36',
    Accept: '*/*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'sec-ch-ua': '"Chromium";v="139", "Not(A:Brand";v="24", "Google Chrome";v="139"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-origin',
    Origin: 'https://tophub.today',
};

const TIMEOUT_MS = 25_000;

/**
 * ofetch 的最小替身：
 * - 设置 TOPHUB_FIXTURE 时读取本地 JSON，用于离线调试渲染逻辑；
 * - 否则带上浏览器请求头发起真实请求。
 */
const ofetch = async (url: string, options: any = {}) => {
    const fixture = process.env.TOPHUB_FIXTURE;

    if (fixture) {
        return JSON.parse(await readFile(fixture, 'utf8'));
    }

    const headers = { ...BROWSER_HEADERS, ...(options.headers ?? {}) };
    const response = await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body: options.body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} ${response.statusText} for ${url} (body ${body.length}B: ${body.slice(0, 120)})`);
    }

    return response.json();
};

export default ofetch;
