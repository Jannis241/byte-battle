import { useEffect, useState } from 'react';
import type { Lang } from '../../../../shared/api';
import { colorize } from '../../monaco';

/** Read-only, syntax-highlighted code. */
export function CodeView({ code, lang }: { code: string; lang: Lang }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setHtml(null);
    void colorize(code, lang).then((h) => alive && setHtml(h));
    return () => {
      alive = false;
    };
  }, [code, lang]);
  return (
    <pre className="overflow-auto rounded-lg border border-line bg-panel-2 px-4 py-3 font-mono text-[13px] leading-relaxed">
      {html === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}
    </pre>
  );
}
