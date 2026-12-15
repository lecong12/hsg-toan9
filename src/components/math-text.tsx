import katex from "katex";
import type { ReactNode } from "react";

/** Render only explicitly delimited math; leave all other source text untouched. */
export default function MathText({ content }: { content: string | null | undefined }) {
  if (!content) return null;
  const token = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = token.exec(content)) !== null) {
    if (match.index > last) nodes.push(<span key={index++} className="math-text-plain">{content.slice(last, match.index)}</span>);
    const display = match[1] !== undefined;
    const latex = display ? match[1] : match[2];
    let html = "";
    try {
      html = katex.renderToString(latex.trim(), { displayMode: display, throwOnError: false, strict: "ignore", trust: false, output: "htmlAndMathml" });
    } catch {
      html = "";
    }
    nodes.push(html
      ? <span key={index++} className={display ? "math-block" : "math-inline"} dangerouslySetInnerHTML={{ __html: html }} />
      : <span key={index++} className="math-render-fallback">{latex}</span>);
    last = token.lastIndex;
  }
  if (last < content.length) nodes.push(<span key={index++} className="math-text-plain">{content.slice(last)}</span>);
  return <>{nodes}</>;
}
