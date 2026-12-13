// 依次生成日榜 / 周榜 / 月榜，单个榜期失败会重试，全部成功才返回 0。
// 任一榜期最终失败则整体失败，避免把残缺的站点发布出去（Pages 会保留上一次成功的部署）。
import { spawnSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PERIODS = [
    { days: '1', label: '日榜' },
    { days: '7', label: '周榜' },
    { days: '30', label: '月榜' },
];

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 30_000;
const GAP_MS = 3_000;

const outDir = process.env.OUT_DIR ?? 'public';
await mkdir(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0;

for (const { days, label } of PERIODS) {
    let ok = false;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        console.log(`\n=== ${label} (days=${days}) 第 ${attempt}/${MAX_ATTEMPTS} 次 ===`);
        const result = spawnSync(process.execPath, ['build/run.mjs', days], {
            stdio: 'inherit',
            env: { ...process.env, OUT_DIR: outDir },
        });

        if (result.status === 0) {
            ok = true;
            break;
        }

        console.warn(`[warn] ${label} 第 ${attempt} 次失败（exit ${result.status}）`);
        if (attempt < MAX_ATTEMPTS) {
            console.log(`[wait] ${RETRY_DELAY_MS / 1000}s 后重试`);
            await sleep(RETRY_DELAY_MS);
        }
    }

    if (!ok) {
        failed++;
        console.error(`[error] ${label} 连续 ${MAX_ATTEMPTS} 次失败`);
    }

    await sleep(GAP_MS);
}

if (failed > 0) {
    console.error(`\n[error] 共 ${failed} 个榜期生成失败，本次不发布`);
    process.exit(1);
}

console.log(`\n[done] 全部榜期生成成功，输出目录：${outDir}`);
