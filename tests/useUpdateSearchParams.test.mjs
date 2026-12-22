import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { transformFileSync } from '@babel/core';
import ts from 'typescript';

function compileHook(navigation) {
  // 타입 제거 전에 React Compiler를 실행해야 배포 빌드의 오버로드 변환 오류를 재현할 수 있다.
  const path = fileURLToPath(new URL('../src/hooks/useUpdateSearchParams.ts', import.meta.url));
  const { code } = transformFileSync(path, {
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: ['babel-plugin-react-compiler'],
  });
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ESNext },
  });
  const cache = [];
  const modules = {
    'next/navigation': navigation,
    'react/compiler-runtime': { c: () => cache },
  };
  const exports = {};
  runInNewContext(outputText, { exports, URLSearchParams, require: (id) => modules[id] });
  return exports.useUpdateSearchParams;
}

test('배포 빌드에서 첫 렌더와 URL 변경 직후에도 관심글 탭 전환과 검색이 동작한다', () => {
  let params = new URLSearchParams('type=jobs&sort=oldest&q=react');
  const visits = [];
  const router = {
    push(url, { scroll }) {
      visits.push([url, scroll]);
      params = new URL(url, 'https://example.com').searchParams;
    },
  };
  const render = compileHook({
    useRouter: () => router,
    usePathname: () => '/mypage/bookmarks',
    useSearchParams: () => params,
  });

  render()({ type: 'groups', sort: 'latest', q: null });
  render()({ type: 'info', sort: 'all', q: null });
  render()({ type: 'jobs', sort: 'latest', q: null });
  render()('q', 'next js');
  render()('q', ' ');

  assert.deepEqual(visits, [
    ['/mypage/bookmarks?type=groups&sort=latest', false],
    ['/mypage/bookmarks?type=info&sort=all', false],
    ['/mypage/bookmarks?type=jobs&sort=latest', false],
    ['/mypage/bookmarks?type=jobs&sort=latest&q=next+js', false],
    ['/mypage/bookmarks?type=jobs&sort=latest', false],
  ]);
});
