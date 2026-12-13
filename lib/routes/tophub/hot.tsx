import { renderToString } from 'hono/jsx/dom/server';

import { config } from '@/config';
import type { DataItem, Route } from '@/types';
import ofetch from '@/utils/ofetch';
import { parseDate } from '@/utils/time';

const PERIODS: Record<number, string> = {
    1: '日榜',
    7: '周榜',
    30: '月榜',
};

const SITE_LINK = 'https://tophub.today/hot';
const SITE_DESCRIPTION = '汇聚全网热门榜单，精选大家关注的热点话题。';
const SITE_IMAGE = 'https://file.ipadown.com/tophub/assets/images/icon/icon-hot.png';

type HotItem = {
    ID: number;
    title: string;
    description?: string;
    thumbnail?: string;
    url: string;
    time?: number;
    sitename?: string;
    logo?: string;
    views?: string;
};

type HotResponse = {
    status: number;
    msg?: string;
    data?: HotItem[];
};

export const route: Route = {
    path: '/hot/:days?',
    categories: ['new-media'],
    example: '/tophub/hot/7',
    parameters: {
        days: {
            description: '榜单周期，`1` 为日榜，`7` 为周榜，`30` 为月榜',
            default: '1',
            options: [
                { value: '1', label: '日榜' },
                { value: '7', label: '周榜' },
                { value: '30', label: '月榜' },
            ],
        },
    },
    features: {
        requireConfig: [
            {
                name: 'TOPHUB_COOKIE',
                optional: true,
                description: '仅在榜单条目返回今日热榜跳转链接时使用，用于获取原始链接',
            },
        ],
        requirePuppeteer: false,
        antiCrawler: false,
        supportBT: false,
        supportPodcast: false,
        supportScihub: false,
    },
    radar: [
        {
            source: ['tophub.today/hot'],
            target: '/hot',
        },
    ],
    name: '实时榜中榜',
    maintainers: ['coffeetang-haitao'],
    handler,
    description: `:::tip
站点通过 \`POST https://tophub.today/hot/days\` 接口切换日榜 / 周榜 / 月榜，本路由直接订阅该接口，条目摘要、封面图与发布时间均来自接口，并按榜单排名顺序输出。

今日热榜对高频访问会触发安全验证（403），请保持 RSSHub 缓存开启，不要将刷新间隔设置得过短。
:::`,
};

const getSupportedDays = (days?: string) => {
    const parsed = Number.parseInt(days ?? '', 10);
    return parsed in PERIODS ? parsed : 1;
};

const fetchHotList = async (days: number): Promise<HotItem[]> => {
    let response: HotResponse;

    try {
        response = await ofetch<HotResponse>('https://tophub.today/hot/days', {
            method: 'POST',
            body: new URLSearchParams({ days: String(days) }).toString(),
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                Referer: SITE_LINK,
                'X-Requested-With': 'XMLHttpRequest',
                ...(config.tophub?.cookie ? { Cookie: config.tophub.cookie } : {}),
            },
        });
    } catch (error) {
        throw new Error('今日热榜请求失败，站点可能对当前 IP 触发了安全验证，请降低刷新频率或稍后重试', { cause: error });
    }

    if (response?.status !== 200 || !Array.isArray(response.data)) {
        throw new Error(response?.msg ?? '今日热榜返回了非预期的数据，接口可能已变更');
    }

    return response.data;
};

const renderDescription = (item: HotItem, rank: number) =>
    renderToString(
        <div>
            <p>
                <b>No.{rank}</b>
                {item.views ? ` ‧ ${item.views}` : ''}
            </p>
            {item.description ? <p>{item.description}</p> : null}
            {item.thumbnail ? (
                <p>
                    <img src={item.thumbnail} alt='' />
                </p>
            ) : null}
        </div>
    );

async function handler(ctx) {
    const days = getSupportedDays(ctx.req.param('days'));

    const list = await fetchHotList(days);

    const items: DataItem[] = list.map((item, index) => ({
        title: item.title,
        link: item.url,
        description: renderDescription(item, index + 1),
        author: item.sitename,
        category: item.sitename ? [item.sitename] : undefined,
        image: item.thumbnail || item.logo,
        guid: `tophub/hot/${item.ID}`,
        pubDate: item.time ? parseDate(item.time, 'X') : undefined,
    }));

    return {
        title: `实时榜中榜 ‧ ${PERIODS[days]}`,
        link: SITE_LINK,
        description: SITE_DESCRIPTION,
        image: SITE_IMAGE,
        sortItems: false,
        item: items,
    };
}
