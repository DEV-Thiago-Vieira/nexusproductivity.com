export type ChangelogBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] };

export type Release = { version: string; title: string; blocks: ChangelogBlock[] };

export type InlinePart = { kind: "text" | "bold" | "italic" | "code"; text: string };

const RELEASE = /^## v(\S+)\s+—\s+(.+)$/;

export function parseChangelog(markdown: string): Release[] {
  const releases: Release[] = [];
  let current: Release | null = null;
  let paragraph: string[] = [];

  const flush = () => {
    if (current && paragraph.length > 0) current.blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const release = RELEASE.exec(line);
    if (release) {
      flush();
      current = { version: release[1], title: release[2], blocks: [] };
      releases.push(current);
      continue;
    }
    if (!current) continue;
    if (line === "") {
      flush();
      continue;
    }
    if (line.startsWith("### ")) {
      flush();
      current.blocks.push({ kind: "heading", text: line.slice(4) });
      continue;
    }
    if (line.startsWith("- ")) {
      flush();
      const last = current.blocks.at(-1);
      if (last?.kind === "list") last.items.push(line.slice(2));
      else current.blocks.push({ kind: "list", items: [line.slice(2)] });
      continue;
    }
    paragraph.push(line);
  }
  flush();
  return releases;
}

const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\*(.+?)\*|\[([^\]]+)\]\([^)]*\)/g;

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const pushText = (value: string) => {
    if (value === "") return;
    const last = parts.at(-1);
    if (last?.kind === "text") last.text += value;
    else parts.push({ kind: "text", text: value });
  };
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    pushText(text.slice(index, match.index));
    const [, bold, code, italic, link] = match;
    if (bold !== undefined) parts.push({ kind: "bold", text: bold });
    else if (code !== undefined) parts.push({ kind: "code", text: code });
    else if (italic !== undefined) parts.push({ kind: "italic", text: italic });
    else pushText(link);
    index = match.index + match[0].length;
  }
  pushText(text.slice(index));
  return parts;
}
