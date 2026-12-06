import { memo } from 'react';
import Markdown, { type Components, type Options } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';

import { cn } from '@/lib/cn';

import styles from './ProblemMarkdown.module.css';

type ProblemMarkdownProps = {
  children: string;
  className?: string;
};

const REHYPE_PLUGINS: Options['rehypePlugins'] = [[rehypeHighlight, { detect: false }]];
const REMARK_REHYPE_OPTIONS: Options['remarkRehypeOptions'] = {
  handlers: {
    // 기존 HTML 예제도 실행하지 않고 원문의 줄바꿈과 들여쓰기를 보존한다.
    html: (_state, node) => ({
      type: 'element',
      tagName: 'span',
      properties: { className: [styles.literalHtml] },
      children: [{ type: 'text', value: node.value }],
    }),
  },
};
const COMPONENTS: Components = {
  pre: ({ children }) => (
    <pre tabIndex={0} aria-label="코드 예제">
      {children}
    </pre>
  ),
};

/** 문제 본문의 Markdown과 명시된 언어의 코드를 표시하고 HTML은 텍스트로 유지한다. */
const ProblemMarkdown = memo(function ProblemMarkdown({
  children,
  className,
}: ProblemMarkdownProps) {
  return (
    <div className={cn(styles.markdown, className)}>
      <Markdown
        rehypePlugins={REHYPE_PLUGINS}
        remarkRehypeOptions={REMARK_REHYPE_OPTIONS}
        components={COMPONENTS}
      >
        {children}
      </Markdown>
    </div>
  );
});

export default ProblemMarkdown;
