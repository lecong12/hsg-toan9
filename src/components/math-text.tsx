import katex from "katex";
import type { ReactNode } from "react";

const EXPLICIT_MATH =
  /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

const SYSTEM_PATTERN =
  /\b(Giải\s+hệ(?:\s+phương\s+trình)?)\s+([^;\n]+?)\s*;\s*([^.;\n]+?)(?=\.|$)/gi;

const SUBPART_PATTERN = /(^|[\n:;.!?]\s+)(\(?[a-h]\))(?=\s)/gim;

const MATH_ATOM = String.raw`(?:√\s*(?:[A-Za-z0-9]+|\([^()]+\))|[A-Za-zαβγδεζηθικλμνξοπρστυφχψω]+(?:[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+)?|\d+(?:\/\d+)?|\([^()]+\))`;

const MATH_RUN = new RegExp(
  `${MATH_ATOM}(?:\\s*[+\\-*/=<>≤≥≠≈±×÷·−∈∉⊂⊃∥⊥]\\s*${MATH_ATOM})+`,
  "g",
);

const SUPER: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁺": "+",
  "⁻": "-",
  "⁼": "=",
  "⁽": "(",
  "⁾": ")",
};

const SUB: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

function convertUnicodeMath(source: string): string {
  let value = source
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾]+/g, (s) =>
      "^{" + [...s].map((c) => SUPER[c] ?? c).join("") + "}",
    )
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, (s) =>
      "_{" + [...s].map((c) => SUB[c] ?? c).join("") + "}",
    )
    .replace(
      /√\s*([A-Za-z0-9]+|\([^()]*\))/g,
      (_, term: string) =>
        "\\sqrt{" +
        (term.startsWith("(") ? term.slice(1, -1) : term) +
        "}",
    )
    .replace(/α/g, "\\alpha ")
    .replace(/β/g, "\\beta ")
    .replace(/γ/g, "\\gamma ")
    .replace(/δ/g, "\\delta ")
    .replace(/θ/g, "\\theta ")
    .replace(/π/g, "\\pi ")
    .replace(/σ/g, "\\sigma ")
    .replace(/ω/g, "\\omega ")
    .replace(/≤/g, "\\le ")
    .replace(/≥/g, "\\ge ")
    .replace(/[≠≢≭]/g, "\\ne ")
    .replace(/≈/g, "\\approx ")
    .replace(/±/g, "\\pm ")
    .replace(/×/g, "\\times ")
    .replace(/÷/g, "\\div ")
    .replace(/·/g, "\\cdot ")
    .replace(/−/g, "-")
    .replace(/∞/g, "\\infty ")
    .replace(/∈/g, "\\in ")
    .replace(/∉/g, "\\notin ")
    .replace(/⊂/g, "\\subset ")
    .replace(/⊃/g, "\\supset ")
    .replace(/∥/g, "\\parallel ")
    .replace(/⊥/g, "\\perp ")
    .replace(/°/g, "^{\\circ}");

  value = value.replace(
    /\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g,
    (_, a: string, b: string) => "\\frac{" + a + "}{" + b + "}",
  );
  value = value.replace(
    /([A-Za-z0-9]+|\([^()]+\))\s*\/\s*([A-Za-z0-9]+|\([^()]+\))/g,
    (_, a: string, b: string) =>
      "\\frac{" +
      (a.startsWith("(") ? a.slice(1, -1) : a) +
      "}{" +
      (b.startsWith("(") ? b.slice(1, -1) : b) +
      "}",
  );

  return value;
}

function renderMath(latex: string, display: boolean, key: number): ReactNode {
  try {
    const html = katex.renderToString(latex.trim(), {
      displayMode: display,
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "htmlAndMathml",
    });

    return (
      <span
        key={key}
        className={display ? "math-block" : "math-inline"}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return (
      <span key={key} className="math-render-fallback">
        {latex}
      </span>
    );
  }
}

/** Split labeled subparts for presentation only; stored Workbook text is never changed. */
export default function MathText({
  content,
}: {
  content: string | null | undefined;
}) {
  if (!content) return null;

  content = content.replace(/\\\n(?![A-Za-z])/g, "\n");

  let key = 0;
  const nextKey = () => key++;

  const normalized = content
    .replace(/\r\n?/g, "\n")
    .replace(/(?:^|\n)[ \t]*\.[ \t]*(?=\n|$)/g, "\n")
    .trim();

  // Separate genuine paragraphs and numbered/bulleted solution steps, while
  // preserving the original wording and all math source.
  const blocks = normalized
    .split(/\n[ \t]*\n+|(?=^\s*(?:(?:Bước\s*)?\d+[.)]|[-•]\s+))/gim)
    .filter((block) => block.trim());

  return (
    <div className="math-text-content">
      {blocks.map((block) => {
        const markers = [...block.matchAll(SUBPART_PATTERN)];

        if (!markers.length) {
          return (
            <p className="math-text-paragraph" key={nextKey()}>
              {renderMathSegments(block, nextKey)}
            </p>
          );
        }

        const nodes: ReactNode[] = [];
        let cursor = 0;

        for (let i = 0; i < markers.length; i++) {
          const marker = markers[i];
          const boundaryStart = marker.index ?? 0;
          const labelStart = boundaryStart + marker[0].length;
          const end =
            i + 1 < markers.length
              ? (markers[i + 1].index ?? block.length)
              : block.length;

          if (boundaryStart > cursor) {
            nodes.push(
              ...renderMathSegments(
                block.slice(cursor, boundaryStart),
                nextKey,
              ),
            );
          }

          const partText = block.slice(labelStart, end).trim();

          nodes.push(
            <div key={nextKey()} className="statement-line">
              <span className="math-text-plain">{marker[2]}</span>{" "}
              {renderMathSegments(partText, nextKey)}
            </div>,
          );

          cursor = end;
        }

        if (cursor < block.length) {
          nodes.push(...renderMathSegments(block.slice(cursor), nextKey));
        }

        return (
          <div className="math-text-paragraph" key={nextKey()}>
            {nodes}
          </div>
        );
      })}
    </div>
  );
}

function renderMathSegments(
  text: string,
  nextKey: () => number,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(EXPLICIT_MATH)) {
    const start = match.index ?? 0;

    if (start > last) {
      nodes.push(
        ...renderPlainWithAutoMath(text.slice(last, start), nextKey),
      );
    }

    const latex = match[1] ?? match[2] ?? match[3] ?? match[4] ?? "";
    const display = match[1] !== undefined || match[3] !== undefined;

    nodes.push(renderMath(latex, display, nextKey()));
    last = start + match[0].length;
  }

  if (last < text.length) {
    nodes.push(...renderPlainWithAutoMath(text.slice(last), nextKey));
  }

  return nodes;
}

function renderPlainWithAutoMath(
  text: string,
  nextKey: () => number,
): ReactNode[] {
  const systems = [...text.matchAll(SYSTEM_PATTERN)];

  if (systems.length) {
    const nodes: ReactNode[] = [];
    let cursor = 0;

    for (const system of systems) {
      const start = system.index ?? 0;
      if (start < cursor) continue;

      nodes.push(
        ...renderAutoMathOnly(text.slice(cursor, start), nextKey),
      );
      nodes.push(
        <span key={nextKey()} className="math-text-plain">
          {system[1]}
        </span>,
      );

      const first = convertUnicodeMath(system[2].trim());
      const second = convertUnicodeMath(system[3].trim());

      nodes.push(
        renderMath(
          "\\begin{cases}" + first + "\\\\" + second + "\\end{cases}",
          true,
          nextKey(),
        ),
      );

      cursor = start + system[0].length;
    }

    if (cursor < text.length) {
      nodes.push(...renderAutoMathOnly(text.slice(cursor), nextKey));
    }

    return nodes;
  }

  return renderAutoMathOnly(text, nextKey);
}

function renderAutoMathOnly(
  text: string,
  nextKey: () => number,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(MATH_RUN)) {
    const candidate = match[0].trim();

    if (
      !/[=<>≤≥≠≢≭≈+*/√×÷·^∈∉⊂⊃∥⊥]/.test(candidate) ||
      !/[A-Za-z0-9]/.test(candidate)
    ) {
      continue;
    }

    const start =
      (match.index ?? 0) + match[0].indexOf(candidate);
    const end = start + candidate.length;

    if (start > last) {
      nodes.push(
        <span key={nextKey()} className="math-text-plain">
          {text.slice(last, start)}
        </span>,
      );
    }

    nodes.push(
      renderMath(convertUnicodeMath(candidate), false, nextKey()),
    );
    last = end;
  }

  if (last < text.length) {
    nodes.push(
      <span key={nextKey()} className="math-text-plain">
        {text.slice(last)}
      </span>,
    );
  }

  return nodes.length
    ? nodes
    : [
        <span key={nextKey()} className="math-text-plain">
          {text}
        </span>,
      ];
}
