/**
 * 本地验证用的 parseDate 替身，仅覆盖路由用到的 Unix 秒级时间戳（'X'）场景。
 * RSSHub 中实际的 parseDate 返回 Temporal.Instant。
 */
export const parseDate = (input: string | number, format?: string) => {
    if (format === 'X') {
        return new Date(Number(input) * 1000).toISOString();
    }
    return new Date(input).toISOString();
};
