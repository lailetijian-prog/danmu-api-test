// QX 插件生成脚本：esbuild 直接打包原 danmu_api 代码（与 Forward 同路线）。
//
// 用法：
//   node build-qx-plugin.js [--debug] [--no-ui] [--script-url <url>]
//
// 产物：
//   dist/danmu-qx.js       脚本本体（--debug 时为 danmu-qx.debug.js）
//   dist/danmu-qx.plugin   插件壳子，脚本引用默认本地文件名，
//                            --script-url 指定托管地址（Gist raw / 仓库 raw 等）
//   dist/danmu-qx.js.meta.json  esbuild metafile
//
// 裁剪清单（QX 脚本环境无文件系统/长驻进程）：
//   Redis/Upstash/本地 Redis/多实例共享、部署运维、Bangumi-Data 数据集、
//   dan-any Full(WASM) 与二进制导出格式、实时日志推送、代理服务、
//   SSRF DNS 解析与 IP 固定、服务端限流/IP 黑名单。
// 其余功能尽量保留；小桩/薄替换合在 qx/stubs.js 与 qx/redis-util.js，
// 同一文件可被多条原路径映射（导出面为并集），改一处即全生效。
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { Globals } from './danmu_api/configs/globals.js';

const argv = process.argv.slice(2);
const debugBuild = argv.includes('--debug');
const noUi = argv.includes('--no-ui');
const scriptUrlIndex = argv.indexOf('--script-url');
const scriptUrl = scriptUrlIndex >= 0 ? argv[scriptUrlIndex + 1] : '';
if (scriptUrlIndex >= 0 && !scriptUrl) {
  console.error('--script-url 需要一个 URL 参数');
  process.exit(1);
}

const outputFile = debugBuild ? 'dist/danmu-qx.debug.js' : 'dist/danmu-qx.js';
const polyfillContent = fs.readFileSync('qx/polyfill.js', 'utf8');
const liteProcessContent = fs.readFileSync('forward/dan-any-process-fwd.js', 'utf8');

// 构建期模块替换：key 为仓库相对路径，value 为文件路径或内联源码
const replacements = {
  'danmu_api/utils/http-util.js': 'qx/http-util.js',
  'danmu_api/utils/redis-util.js': 'qx/redis-util.js',
  'danmu_api/utils/local-redis-util.js': 'qx/redis-util.js',
  'danmu_api/utils/comment-cache-store.js': 'qx/comment-cache-store.js',
  'danmu_api/utils/local-danmu-store.js': 'qx/local-danmu-store.js',
  'danmu_api/utils/bangumi-data-util.js': 'qx/stubs.js',
  'danmu_api/utils/dan-any.js': 'qx/dan-any.js',
  'danmu_api/utils/device-identity-util.js': 'qx/stubs.js',
  'danmu_api/configs/handlers/handler-factory.js': 'qx/stubs.js',
  // Forward 的 lite process 注入到原路径后，其 ./dan-any-lite-mapping.js 相对引用成立
  'danmu_api/utils/dan-any-process.js': { contents: liteProcessContent },
  // 动漫共和国/囧次元依赖 node:crypto 的 AES/HMAC/Ed25519 同步实现，QX 宿主无对应能力，与 Forward 一致置空
  'danmu_api/sources/dongmanguo.js': { contents: `
    export default class DongmanguoSource {
      async search() { return []; }
      async handleAnimes() { return []; }
      async getEpisodes() { return []; }
      async getComments() { return []; }
      async getSegmentComments() { return []; }
    }
  ` },
  'danmu_api/sources/jcy.js': { contents: `export { default } from './dongmanguo.js';` },
};
if (noUi) {
  replacements['danmu_api/ui/template.js'] = {
    contents: `export const HTML_TEMPLATE = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>danmu_api (QX)</title></head><body><h1>管理 UI 未包含在此构建中</h1><p>本插件以 --no-ui 构建，API 接口不受影响。如需管理界面，请使用带 UI 的构建重新生成插件。</p></body></html>';`,
  };
}

const nodeShims = {
  'node:async_hooks': 'qx/stubs.js',
  'node:crypto': 'qx/stubs.js',
};

// 替换按解析后的绝对路径匹配：无扩展名 import、./ 与 ../ 等不同写法、
// 以仓库根为基准的 alias 写法都归一到同一绝对路径，不会静默漏替换。
// 构建前校验替换表两端文件都存在，构建后校验每条替换都确实命中过，
// 未命中直接构建失败（多半是上游改了 import 路径、替换表过期）。
const replacementByAbsPath = new Map(
  Object.entries(replacements).map(([key, value]) => [path.resolve(key), { key, value }]));
const replacementHits = new Set();
for (const [key, value] of Object.entries(replacements)) {
  if (!fs.existsSync(path.resolve(key))) {
    console.error(`QX 构建替换表过期：被替换文件不存在 ${key}`);
    process.exit(1);
  }
  if (typeof value === 'string' && !fs.existsSync(path.resolve(value))) {
    console.error(`QX 构建替换表错误：替换目标不存在 ${value}（key: ${key}）`);
    process.exit(1);
  }
}
for (const [specifier, shim] of Object.entries(nodeShims)) {
  if (!fs.existsSync(path.resolve(shim))) {
    console.error(`QX 构建替换表错误：Node shim 不存在 ${shim}（${specifier}）`);
    process.exit(1);
  }
}

function replacementPlugin() {
  return {
    name: 'loon-replacements',
    setup(build) {
      build.onResolve({ filter: /^node:/ }, args => {
        const shim = nodeShims[args.path];
        if (shim) return { path: path.resolve(shim) };
        return { errors: [{ text: `QX 构建不支持 Node 内置模块: ${args.path}（importer: ${args.importer}）` }] };
      });
      build.onResolve({ filter: /.*/ }, args => {
        if (!args.importer || args.kind === 'entry-point') return null;
        const specifier = args.path.split('?')[0];
        const base = specifier.startsWith('.') || path.isAbsolute(specifier)
          ? path.resolve(path.dirname(args.importer), specifier)
          : path.resolve(specifier);
        const candidates = [base, `${base}.js`, `${base}.mjs`, path.join(base, 'index.js')];
        for (const candidate of candidates) {
          const hit = replacementByAbsPath.get(candidate);
          if (!hit) continue;
          replacementHits.add(hit.key);
          if (typeof hit.value === 'string') return { path: path.resolve(hit.value) };
          return { path: candidate, namespace: 'loon-inline' };
        }
        return null;
      });
      build.onLoad({ filter: /.*/, namespace: 'loon-inline' }, args => ({
        contents: replacementByAbsPath.get(args.path).value.contents,
        loader: 'js',
        resolveDir: path.dirname(args.path),
      }));
    },
  };
}

const bufferBundle = await esbuild.build({
  stdin: { contents: "import { Buffer } from 'buffer'; globalThis.Buffer = Buffer;", resolveDir: process.cwd(), loader: 'js' },
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020', minify: !debugBuild, write: false,
});
const bufferCode = bufferBundle.outputFiles[0].text;
const bannerPolyfill = bufferCode + '\n' + (debugBuild
  ? polyfillContent
  : (await esbuild.transform(polyfillContent, { minify: true, loader: 'js' })).code);

const result = await esbuild.build({
  entryPoints: ['qx/runtime-entry.js'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  charset: 'utf8',
  minify: !debugBuild,
  sourcemap: false,
  metafile: true,
  outfile: outputFile,
  banner: { js: bannerPolyfill },
  // __FORWARD_WIDGET__ 是原代码里既有的「脚本运行时、无文件系统」标记
  // （cache-util/remote-table-util/http-shared-ssrf 等据此跳过 fs 动态 import），
  // QX 同属此类运行时，故一并置 true；__QX_PLUGIN__ 供将来区分。
  define: {
    'globalThis.__QX_PLUGIN__': 'true',
    'globalThis.__FORWARD_WIDGET__': 'true',
  },
  plugins: [replacementPlugin()],
  logLevel: 'info',
});

const missedReplacements = Object.keys(replacements).filter(key => !replacementHits.has(key));
if (missedReplacements.length) {
  console.error(`QX 构建替换未命中（上游 import 路径可能已变，替换表需更新）:\n${missedReplacements.join('\n')}`);
  process.exit(1);
}

const inputs = Object.keys(result.metafile.inputs);
// dan-any 只允许 lite/catalog 入口及其内部 chunk（与 Forward 同一白名单，
// 另加 catalog 与 ready chunk）；Full/WASM 入口混入即失败
const allowedLiteEntry = /\/dist\/(?:lite\.js|exports\/lite\/|exports\/adapters\/catalog\/|api-[^/]+\.js|lite-[^/]+\.js|script-convert-[^/]+\.js|watermark-[^/]+\.js|runtime-[^/]+\.js|ready-[^/]+\.js)/;
const forbidden = inputs.filter(input =>
  input === 'danmu_api/utils/http-util.js'
  || input === 'danmu_api/utils/local-redis-util.js'
  || input === 'danmu_api/utils/bangumi-data-util.js'
  || input === 'danmu_api/utils/proxy-server-util.js'
  || (input.startsWith('danmu_api/configs/handlers/') && input !== 'danmu_api/configs/handlers/base-handler.js')
  || /node_modules\/(?:pako|redis|@redis|@upstash|undici|node-fetch|@ani-uni\/dan-any|@bufbuild\/protobuf)\//.test(input)
  || (/@dan-uni\/dan-any\//.test(input) && !allowedLiteEntry.test(input)));
const externalImports = Object.values(result.metafile.outputs)
  .flatMap(output => output.imports.filter(entry => entry.external));
if (externalImports.length) {
  console.error(`QX 构建存在外部 import:\n${JSON.stringify(externalImports, null, 2)}`);
  process.exit(1);
}
if (forbidden.length) {
  console.error(`QX 构建混入了禁用输入:\n${forbidden.join('\n')}`);
  process.exit(1);
}

const bundleText = fs.readFileSync(outputFile, 'utf8');
const residualNodeImports = bundleText.match(/(?:from\s*|import\s*\(|require\s*\()\s*["']node:[^"']*["']/g);
if (residualNodeImports) {
  console.error(`QX 构建残留 node: import:\n${[...new Set(residualNodeImports)].join('\n')}`);
  process.exit(1);
}

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(`${outputFile}.meta.json`, JSON.stringify(result.metafile, null, 2));

const size = fs.statSync(outputFile).size;
console.log(`QX 构建完成: ${outputFile} (${size} bytes, ${(size / 1024 / 1024).toFixed(2)} MB)${noUi ? ' [no-ui]' : ''}${debugBuild ? ' [debug]' : ''}`);
if (size > 2 * 1024 * 1024) {
  console.warn('警告: 脚本超过 2MB，真机解析耗时与内存需实测；可考虑 --no-ui 构建');
}
