import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { withoutEmojis } from "../lib/emoji";
import { withoutPageTags } from "../lib/pageTags";

type Props = { text: string };

// rehype-raw lets the quiz's <details> work; rehype-sanitize (GitHub's safe list) then strips
// scripts and event handlers, because the text comes from a model.
const REHYPE_PLUGINS = [rehypeRaw, rehypeSanitize, rehypeHighlight];
const REMARK_PLUGINS = [remarkGfm];

/** Renders model output as safe Markdown (tables, code highlighting, click-to-reveal answers). */
export function Markdown({ text }: Props) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS}>
        {withoutPageTags(withoutEmojis(text))}
      </ReactMarkdown>
    </div>
  );
}
