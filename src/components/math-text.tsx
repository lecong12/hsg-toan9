import katex from "katex";
import type { ReactNode } from "react";

const EXPLICIT_MATH = /\\\\\\[([\\s\\S]+?)\\\\\\]|\\\\\\(([\\s\\S]+?)\\\\\\)/g;
const MATH_RUN = /[A-Za-z0-9\\s_{}()[\\]\\.,;:+*=<>≤≥≠≈±×÷·√∞∈∉∩∪²³⁰¹⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉⁺⁻⁼⁽⁾−–]+/g;
const SUPER: Record<string, string> = { "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁺":"+","⁻":"-","⁼":"=","⁽":"(","⁾":")" };
const SUB: Record<string, string> = { "₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9" };

function convertUnicodeMath(source: string): string {
  let value = source.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾]+/g, (s) => `^{${[...s].map(c => SUPER[c] ?? c).join("")}}`)
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, (s) => `_{${[...s].map(c => SUB[c] ?? c).join("")}}`)
    .replace(/√\\s*([A-Za-z0-9]+|\\([^()]*\\))/g, (_, term: string) => `\\sqrt{${term.startsWith("(") ? term.slice(1,-1) : term}}`)
    .replace(/≤/g,"\\le ").replace(/≥/g,"\\ge ").replace(/≠/g,"\\ne ")
    .replace(/≈/g,"\\approx ").replace(/±/g,"\\pm ").replace(/×/g,"\\times ")
    .replace(/÷/g,"\\div ").replace(/·/g,"\\cdot ").replace(/−/g,"-");
  // Parenthesized numerator/denominator is the most common workbook fraction form.
  value = value.replace(/\\(([^()]+)\\)\\s*\\/\\s*\\(([^()]+)\\)/g, (_, a: string, b: string) => `\\frac{${a}}{${b}}`);
  // Simple fractions such as a/b, (x+1)/2 and 1/(x-1).
  value = value.replace(/([A-Za-z0-9]+|\\([^()]+\\))\\s*\\/\\s*([A-Za-z0-9]+|\\([^()]+\\))/g, (_, a: string, b: string) => `\\frac{${a.startsWith("(") ? a.slice(1,-1) : a}}{${b.startsWith("(") ? b.slice(1,-1) : b}}`);
  return value;
}

function renderMath(latex: string, display: boolean, key: number): ReactNode {
  try {
    const html = katex.renderToString(latex.trim(), { displayMode: display, throwOnError: false, strict: "ignore", trust: false, output: "htmlAndMathml" });
    return <span key={key} className={display ? "math-block" : "math-inline"} dangerouslySetInnerHTML={{ __html: html }} />;
  } catch {
    return <span key={key} className="math-render-fallback">{latex}</span>;
  }
}

/**
 * Shared math renderer:
 * - explicit LaTeX delimiters are always honored;
 * - common Unicode workbook notation is auto-typeset without changing stored source text;
 * - ordinary Vietnamese prose remains ordinary text.
 */
export default function MathText({ content }: { content: string | null | undefined }) {
  if (!content) return null;
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  let match: RegExpExecArray | null;

  EXPLICIT_MATH.lastIndex = 0;
  while ((match = EXPLICIT_MATH.exec(content)) !== null) {
    if (match.index > last) nodes.push(...renderPlainWithAutoMath(content.slice(last, match.index), () => index++));
    nodes.push(renderMath(match[1] ?? match[2], match[1] !== undefined, index++));
    last = EXPLICIT_MATH.lastIndex;
  }
  if (last < content.length) nodes.push(...renderPlainWithAutoMath(content.slice(last), () => index++));
  return <>{nodes}</>;
}

function renderPlainWithAutoMath(text: string, nextKey: () => number): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  MATH_RUN.lastIndex = 0;
  while ((match = MATH_RUN.exec(text)) !== null) {
    const candidate = match[0].trim();
    // Only auto-render runs containing a mathematical relation/operator and a variable or number.
    const hasOperator = /[=<>≤≥≠≈+*/√×÷·^]/.test(candidate);
    const hasOperand = /[A-Za-z0-9]/.test(candidate);
    if (!hasOperator || !hasOperand) continue;
    const leading = match[0].indexOf(candidate);
    const start = match.index + leading;
    const end = start + candidate.length;
    if (start > last) nodes.push(<span key={nextKey()} className="math-text-plain">{text.slice(last, start)}</span>);
    nodes.push(renderMath(convertUnicodeMath(candidate), false, nextKey()));
    last = end;
  }
  if (last < text.length) nodes.push(<span key={nextKey()} className="math-text-plain">{text.slice(last)}</span>);
  return nodes.length ? nodes : [<span key={nextKey()} className="math-text-plain">{text}</span>];
}
