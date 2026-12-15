import katex from "katex";
import type { ReactNode } from "react";

const EXPLICIT_MATH = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;
const SYSTEM_PATTERN = /(Giải\s+hệ)\s+([^;\n]+?)\s*;\s*([^.;\n]+?)(?=\.|$)/gi;
const MATH_RUN = /(?:√\s*[A-Za-z0-9]+|[A-Za-z](?:[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+)?|\d+|\([^()]+\))(?:\s*[+\-*/=<>≤≥≠≈±×÷·−]\s*(?:√\s*[A-Za-z0-9]+|[A-Za-z](?:[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+)?|\d+|\([^()]+\)))+/g;
const SUPER: Record<string, string> = { "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁺":"+","⁻":"-","⁼":"=","⁽":"(","⁾":")" };
const SUB: Record<string, string> = { "₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9" };

function convertUnicodeMath(source: string): string {
  let value = source
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾]+/g, (s) => "^{" + [...s].map(c => SUPER[c] ?? c).join("") + "}")
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, (s) => "_{" + [...s].map(c => SUB[c] ?? c).join("") + "}")
    .replace(/√\s*([A-Za-z0-9]+|\([^()]*\))/g, (_, term: string) => "\\sqrt{" + (term.startsWith("(") ? term.slice(1,-1) : term) + "}")
    .replace(/≤/g,"\\le ").replace(/≥/g,"\\ge ").replace(/≠/g,"\\ne ")
    .replace(/≈/g,"\\approx ").replace(/±/g,"\\pm ").replace(/×/g,"\\times ")
    .replace(/÷/g,"\\div ").replace(/·/g,"\\cdot ").replace(/−/g,"-");
  value = value.replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, (_, a: string, b: string) => "\\frac{" + a + "}{" + b + "}");
  value = value.replace(/([A-Za-z0-9]+|\([^()]+\))\s*\/\s*([A-Za-z0-9]+|\([^()]+\))/g, (_, a: string, b: string) => "\\frac{" + (a.startsWith("(") ? a.slice(1,-1) : a) + "}{" + (b.startsWith("(") ? b.slice(1,-1) : b) + "}");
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

/** Shared renderer for explicit LaTeX and common Unicode notation stored in Workbook. */
export default function MathText({ content }: { content: string | null | undefined }) {
  if (!content) return null;
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of content.matchAll(EXPLICIT_MATH)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(...renderPlainWithAutoMath(content.slice(last, start), () => index++));
    nodes.push(renderMath(match[1] ?? match[2], match[1] !== undefined, index++));
    last = start + match[0].length;
  }
  if (last < content.length) nodes.push(...renderPlainWithAutoMath(content.slice(last), () => index++));
  return <>{nodes}</>;
}

function renderPlainWithAutoMath(text: string, nextKey: () => number): ReactNode[] {
  const systems = [...text.matchAll(SYSTEM_PATTERN)];
  if (systems.length) {
    const nodes: ReactNode[] = [];
    let cursor = 0;
    for (const system of systems) {
      const start = system.index ?? 0;
      if (start < cursor) continue;
      nodes.push(...renderAutoMathOnly(text.slice(cursor, start), nextKey));
      nodes.push(<span key={nextKey()} className="math-text-plain">{system[1]} </span>);
      const first = convertUnicodeMath(system[2].trim());
      const second = convertUnicodeMath(system[3].trim());
      nodes.push(renderMath(String.raw`\begin{cases}${first}\\${second}\end{cases}`, true, nextKey()));
      cursor = start + system[0].length;
    }
    if (cursor < text.length) nodes.push(...renderAutoMathOnly(text.slice(cursor), nextKey));
    return nodes;
  }
  return renderAutoMathOnly(text, nextKey);
}

function renderAutoMathOnly(text: string, nextKey: () => number): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(MATH_RUN)) {
    const candidate = match[0].trim();
    if (!/[=<>≤≥≠≈+*/√×÷·^]/.test(candidate) || !/[A-Za-z0-9]/.test(candidate)) continue;
    const start = (match.index ?? 0) + match[0].indexOf(candidate);
    const end = start + candidate.length;
    if (start > last) nodes.push(<span key={nextKey()} className="math-text-plain">{text.slice(last, start)}</span>);
    nodes.push(renderMath(convertUnicodeMath(candidate), false, nextKey()));
    last = end;
  }
  if (last < text.length) nodes.push(<span key={nextKey()} className="math-text-plain">{text.slice(last)}</span>);
  return nodes.length ? nodes : [<span key={nextKey()} className="math-text-plain">{text}</span>];
}
