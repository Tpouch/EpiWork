import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CopyButton from './CopyButton';
import { cn } from '@/lib/utils';

function textOf(node) {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join('');
  return node?.props?.children ? textOf(node.props.children) : '';
}

// The inner <code> resets the inline chip style so the block keeps one background.
function CodeBlock({ children }) {
  return (
    <div className="relative my-5">
      <pre className="overflow-x-auto rounded-panel bg-sunken p-5 pr-24 font-mono text-[14px] leading-relaxed text-ink [&_code]:rounded-none [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[length:inherit]">
        {children}
      </pre>
      <CopyButton text={textOf(children).replace(/\n$/, '')} className="absolute right-3 top-3" />
    </div>
  );
}

const COMPONENTS = {
  h1: ({ node: _node, children, ...props }) => <h4 className="mt-8 mb-3 text-2xl font-semibold first:mt-0" {...props}>{children}</h4>,
  h2: ({ node: _node, children, ...props }) => <h5 className="mt-7 mb-3 text-xl font-semibold first:mt-0" {...props}>{children}</h5>,
  h3: ({ node: _node, children, ...props }) => <h6 className="mt-6 mb-2 text-lg font-semibold first:mt-0" {...props}>{children}</h6>,
  p: ({ node: _node, ...props }) => <p className="mb-4 last:mb-0" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="mb-4 flex list-disc flex-col gap-1.5 pl-6 marker:text-ink-3" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="mb-4 flex list-decimal flex-col gap-1.5 pl-6 marker:font-mono marker:text-[0.85em] marker:text-ink-3" {...props} />,
  li: ({ node: _node, ...props }) => <li className="pl-1" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a
      className="font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors duration-150 hover:decoration-ink"
      target="_blank"
      rel="noreferrer"
      {...props}
    />
  ),
  code: ({ node: _node, ...props }) => (
    <code className="rounded-[6px] bg-sunken px-1.5 py-0.5 font-mono text-[0.85em] text-ink" {...props} />
  ),
  pre: ({ node: _node, children }) => <CodeBlock>{children}</CodeBlock>,
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="mb-4 rounded-field bg-brand-soft px-5 py-4 text-ink" {...props} />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="mb-4 overflow-x-auto rounded-panel ring-1 ring-line">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => <th className="bg-sunken px-4 py-2.5 text-left font-medium text-ink-2" {...props} />,
  td: ({ node: _node, ...props }) => <td className="border-t border-line px-4 py-2.5 align-top" {...props} />,
  img: ({ node: _node, alt, ...props }) => (
    <img alt={alt ?? ''} loading="lazy" className="my-4 max-w-full rounded-panel ring-1 ring-line" {...props} />
  ),
  hr: () => <hr className="my-8 border-line" />,
};

// Raw HTML in the source is not rendered (react-markdown's default), so host content cannot inject markup.
export default function Markdown({ children, className }) {
  return (
    <div className={cn('min-w-0 break-words text-[17px] leading-[1.7] text-ink', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {children ?? ''}
      </ReactMarkdown>
    </div>
  );
}
