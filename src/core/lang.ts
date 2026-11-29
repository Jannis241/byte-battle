export const LANGS = ['python', 'rust', 'c'] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_EXT: Record<Lang, string> = { python: 'py', rust: 'rs', c: 'c' };

export const LANG_LABEL: Record<Lang, string> = { python: 'Python 3', rust: 'Rust', c: 'C' };
