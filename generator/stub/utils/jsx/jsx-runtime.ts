// RSSHub 通过 tsconfig 的 jsxImportSource: "@/utils/jsx" 接管 JSX 运行时，
// 本地验证时直接转手到 hono 的实现（该 wrapper 只对 children 做了空值收敛）
export { Fragment, jsx, jsxs } from 'hono/jsx/jsx-runtime';
