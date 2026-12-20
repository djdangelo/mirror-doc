import type { Root } from 'mdast';
import { parse } from 'yaml';
import {
  YAML_LOG_LEVEL,
  FRONT_MATTER_FORMAT,
} from '@infrastructure/constants/parsers';

export type FrontMatter =
  | { readonly status: 'absent' }
  | { readonly status: 'parsed'; readonly title?: string }
  | { readonly status: 'invalid'; readonly source: string };

const isRecord = (value: unknown): value is object =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readTitle = (data: unknown): string | undefined => {
  if (!isRecord(data) || !('title' in data)) {
    return undefined;
  }
  const { title } = data;
  const text =
    typeof title === 'string' || typeof title === 'number'
      ? String(title).trim()
      : '';
  return text === '' ? undefined : text;
};

const parseYaml = (source: string): FrontMatter => {
  try {
    const title = readTitle(parse(source, { logLevel: YAML_LOG_LEVEL }));
    return title === undefined
      ? { status: 'parsed' }
      : { status: 'parsed', title };
  } catch {
    return { status: 'invalid', source };
  }
};

export const readFrontMatter = (root: Root): FrontMatter => {
  const first = root.children[0];
  return first?.type === FRONT_MATTER_FORMAT
    ? parseYaml(first.value)
    : { status: 'absent' };
};
