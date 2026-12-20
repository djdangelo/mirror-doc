export interface ElementOptions {
  readonly className?: string;
  readonly text?: string;
  readonly attributes?: Readonly<Record<string, string>>;
}

export const createElement = <K extends keyof HTMLElementTagNameMap>(
  document: Document,
  tag: K,
  options: ElementOptions = {},
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  if (options.className !== undefined) {
    element.className = options.className;
  }
  if (options.text !== undefined) {
    element.textContent = options.text;
  }
  for (const [name, value] of Object.entries(options.attributes ?? {})) {
    element.setAttribute(name, value);
  }
  return element;
};

export interface SelectOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

export const fillSelect = <T extends string>(
  select: HTMLSelectElement,
  options: readonly SelectOption<T>[],
  selected: T,
): void => {
  const document = select.ownerDocument;
  select.replaceChildren(
    ...options.map((option) => {
      const element = createElement(document, 'option', { text: option.label });
      element.value = option.value;
      element.selected = option.value === selected;
      return element;
    }),
  );
};
