// 把 RSSHub 路由文件与本地 stub 一起打包成单文件，绕过 RSSHub 内部的 "@/..." 别名。
// JSX 配置与 RSSHub 的 tsconfig.json 对齐：jsx: react-jsx + jsxImportSource: @/utils/jsx
import { build } from 'esbuild';

await build({
    entryPoints: ['generator/run.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile: 'build/run.mjs',
    jsx: 'automatic',
    jsxImportSource: '@/utils/jsx',
    alias: {
        '@': './generator/stub',
    },
    logLevel: 'info',
});
