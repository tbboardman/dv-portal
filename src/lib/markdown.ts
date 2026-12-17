import type { Element, ElementContent, Root, RootContent } from "hast";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { createHighlighter, type Highlighter } from "shiki";
import { unified } from "unified";

const LANG_ALIASES: Record<string, string> = {
  sv: "system-verilog",
  systemverilog: "system-verilog",
  svh: "system-verilog",
  v: "verilog",
  py: "python",
  sh: "bash",
  shell: "bash",
};
const LANGS = ["system-verilog", "verilog", "python", "bash", "tcl", "json", "yaml", "makefile"];
const LANG_LABELS: Record<string, string> = { "system-verilog": "SYSTEMVERILOG" };

let highlighterPromise: Promise<Highlighter> | undefined;
const getHighlighter = () =>
  (highlighterPromise ??= createHighlighter({ themes: ["github-dark-default"], langs: LANGS }));

const textOf = (node: ElementContent | RootContent): string =>
  node.type === "text" ? node.value : "children" in node ? node.children.map(textOf).join("") : "";

const el = (tagName: string, className: string, children: ElementContent[] = [], props: Element["properties"] = {}): Element => ({
  type: "element",
  tagName,
  properties: { className: className.split(" "), ...props },
  children,
});

function rehypeTerminal() {
  return async (tree: Root) => {
    const highlighter = await getHighlighter();
    const walk = (parent: Root | Element) => {
      parent.children.forEach((child, i) => {
        if (child.type !== "element") return;
        const code = child.tagName === "pre" ? child.children.find((c): c is Element => c.type === "element" && c.tagName === "code") : undefined;
        if (!code) return walk(child);

        const cls = ((code.properties.className as string[] | undefined) ?? []).find((c) => c.startsWith("language-"));
        const requested = cls?.slice("language-".length).toLowerCase() ?? "text";
        const lang = LANG_ALIASES[requested] ?? requested;
        const supported = LANGS.includes(lang);
        const source = textOf(code).replace(/\n$/, "");
        const highlighted = highlighter.codeToHast(source, { lang: supported ? lang : "text", theme: "github-dark-default" });
        const pre = highlighted.children[0] as Element;
        pre.properties.className = ["terminal-pre"];
        pre.properties.style = undefined;
        pre.properties.tabIndex = 0;

        const label = LANG_LABELS[lang] ?? (supported ? lang.toUpperCase() : requested === "text" ? "TEXT" : requested.toUpperCase());
        parent.children[i] = el("div", "terminal", [
          el("div", "terminal-bar", [
            el("span", "terminal-dots", [el("span", "dot"), el("span", "dot"), el("span", "dot")]),
            el("span", "terminal-lang", [{ type: "text", value: `> ${label}` }]),
            el("button", "copy-btn", [{ type: "text", value: "[COPY]" }], { type: "button", dataCopy: "", ariaLabel: "Copy code" }),
          ]),
          pre,
        ]);
      });
    };
    walk(tree);
  };
}

function rehypeExternalLinks() {
  return (tree: Root) => {
    const walk = (node: Root | Element) =>
      node.children.forEach((c) => {
        if (c.type !== "element") return;
        if (c.tagName === "a" && /^https?:/.test(String(c.properties.href))) {
          c.properties.target = "_blank";
          c.properties.rel = ["noopener", "noreferrer"];
        }
        walk(c);
      });
    walk(tree);
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeExternalLinks)
  .use(rehypeTerminal)
  .use(rehypeStringify);

export async function renderMarkdown(md: string): Promise<string> {
  return String(await processor.process(md));
}

export async function renderInline(md: string): Promise<string> {
  const html = await renderMarkdown(md);
  const m = html.trim().match(/^<p>([\s\S]*)<\/p>$/);
  return m && !m[1].includes("<p>") ? m[1] : html;
}
