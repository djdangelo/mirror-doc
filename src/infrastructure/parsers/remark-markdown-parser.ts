import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type {
  MarkdownParser,
  ParseResult,
} from '../../domain/contracts/markdown-parser';
import { convertRoot } from './mdast-converter';

const LINE_ENDINGS = /\r\n?/g;

export class RemarkMarkdownParser implements MarkdownParser {
  private readonly processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkFrontmatter, ['yaml']);

  parse(rawMarkdown: string): ParseResult {
    const root = this.processor.parse(rawMarkdown.replace(LINE_ENDINGS, '\n'));
    return convertRoot(root);
  }
}
