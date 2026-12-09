import { Fragment, type ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={index} className="font-semibold text-[#F4F5F9]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

type Block =
  { kind: "paragraph"; text: string } | { kind: "list"; ordered: boolean; items: string[] };

function toBlocks(content: string): Block[] {
  const blocks: Block[] = [];

  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const itemText = bullet?.[1] ?? numbered?.[1];
    const last = blocks.at(-1);

    if (itemText === undefined) {
      blocks.push({ kind: "paragraph", text: line.replace(/^#+\s*/, "") });
    } else if (last?.kind === "list" && last.ordered === Boolean(numbered)) {
      last.items.push(itemText);
    } else {
      blocks.push({ kind: "list", ordered: Boolean(numbered), items: [itemText] });
    }
  }

  return blocks;
}

export function AssistantMessageText({ content }: { content: string }) {
  return (
    <div className="space-y-2">
      {toBlocks(content).map((block, index) => {
        if (block.kind === "paragraph") {
          return <p key={index}>{renderInline(block.text)}</p>;
        }
        const ListTag = block.ordered ? "ol" : "ul";
        return (
          <ListTag
            key={index}
            className={block.ordered ? "list-decimal space-y-1 pl-5" : "list-disc space-y-1 pl-5"}
          >
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderInline(item)}</li>
            ))}
          </ListTag>
        );
      })}
    </div>
  );
}
