// 打包：node 源码/build.mjs   需要 three@0.180.0 和 esbuild（DEPS 指向装了它们的 node_modules 上级目录，缺省用本目录）
import {createRequire} from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {execFileSync} from 'node:child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), deps = process.env.DEPS || here, req = createRequire(path.join(deps, 'x.js')), esbuild = req('esbuild'), R = f => fs.readFileSync(path.join(here, f), 'utf8');
const r = await esbuild.build({entryPoints: [path.join(here, 'js/main.js')], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, target: 'es2020', charset: 'utf8', nodePaths: [path.join(deps, 'node_modules')], legalComments: 'inline'});
if (process.argv.includes('--fonts') || !fs.existsSync(path.join(here, 'fonts/fonts.css'))) execFileSync(process.env.PYTHON || 'python', [path.join(here, 'subset.py')], {stdio: 'inherit'});
const early = (await esbuild.build({entryPoints: [path.join(here, 'js/early.js')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', charset: 'utf8'})).outputFiles[0].text;
const plates = {}; for (const f of fs.readdirSync(path.join(here, 'img'))) plates[f.replace('.png', '')] = 'data:image/png;base64,' + fs.readFileSync(path.join(here, 'img', f)).toString('base64');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = R('index.html').replace('/*FONTS*/', () => R('fonts/fonts.css')).replace('<!--APP-->', () => `<script>window.__PLATES=${JSON.stringify(plates)}</script>\n<script>${early}</script>\n<script>requestAnimationFrame(()=>setTimeout(()=>{${js}\n},40))</script>`);
fs.writeFileSync(path.join(here, '..', '水运仪象台.html'), html); console.log('水运仪象台.html', (html.length / 1e6).toFixed(2), 'MB');
