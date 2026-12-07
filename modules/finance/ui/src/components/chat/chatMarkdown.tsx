import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import { cn } from '@/lib/utils';

/**
 * Markdown renderers for assistant replies (chat-md-* classes in index.css).
 * Shared by the Intelligence chat and the Workspace copilot so both read the same.
 */
export const MD_PLUGINS = [remarkGfm];

export const mdComponents: Components = {
  p: ({ children }) => <p className="chat-md-p">{children}</p>,
  ul: ({ children }) => <ul className="chat-md-ul">{children}</ul>,
  ol: ({ children }) => <ol className="chat-md-ol">{children}</ol>,
  li: ({ children }) => <li className="chat-md-li">{children}</li>,
  strong: ({ children }) => <strong className="chat-md-strong">{children}</strong>,
  em: ({ children }) => <em className="chat-md-em">{children}</em>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="chat-md-a">{children}</a>
  ),
  code: ({ className, children, ...props }) => {
    const isBlock = className?.startsWith('language-');
    if (isBlock) {
      return <code className={cn('chat-md-code-block', className)} {...props}>{children}</code>;
    }
    return <code className="chat-md-code" {...props}>{children}</code>;
  },
  pre: ({ children }) => <pre className="chat-md-pre">{children}</pre>,
  h1: ({ children }) => <h3 className="chat-md-heading">{children}</h3>,
  h2: ({ children }) => <h3 className="chat-md-heading">{children}</h3>,
  h3: ({ children }) => <h3 className="chat-md-heading">{children}</h3>,
  h4: ({ children }) => <h4 className="chat-md-heading chat-md-heading-sm">{children}</h4>,
  table: ({ children }) => (
    <div className="chat-md-table-wrap"><table className="chat-md-table">{children}</table></div>
  ),
  thead: ({ children }) => <thead className="chat-md-thead">{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => <tr className="chat-md-tr">{children}</tr>,
  th: ({ children }) => <th className="chat-md-th">{children}</th>,
  td: ({ children }) => <td className="chat-md-td">{children}</td>,
  hr: () => <hr className="chat-md-hr" />,
  blockquote: ({ children }) => <blockquote className="chat-md-blockquote">{children}</blockquote>,
};
