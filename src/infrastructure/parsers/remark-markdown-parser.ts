import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type {
  MarkdownParser,
  ParseResult,
} from '@domain/contracts/markdown-parser';
import { convertRoot } from '@infrastructure/parsers/mdast-converter';
import {
  LINE_ENDINGS,
  NORMALIZED_LINE_ENDING,
  FRONT_MATTER_FORMAT,
} from '@infrastructure/constants/parsers';

export class RemarkMarkdownParser implements MarkdownParser {
  private readonly processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkFrontmatter, [FRONT_MATTER_FORMAT]);

  parse(rawMarkdown: string): ParseResult {
    const root = this.processor.parse(
      rawMarkdown.replace(LINE_ENDINGS, NORMALIZED_LINE_ENDING),
    );
    return convertRoot(root);
  }
}
