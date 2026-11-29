import { useState } from 'react';
import { LANG_LABEL, LANGS } from '../../../../core/lang';
import type { Lang, ProblemDetail } from '../../../../shared/api';
import { Markdown } from '../../components/Markdown';
import { Tabs } from '../../components/ui';
import { CodeView } from './CodeView';

export function EditorialTab({ problem, lang }: { problem: ProblemDetail; lang: Lang }) {
  const [solutionLang, setSolutionLang] = useState<Lang>(lang);
  return (
    <div className="px-5 py-4" data-testid="editorial">
      <Markdown text={problem.editorial} />
      <h2 className="mt-8 mb-2 text-base font-semibold">Reference solution</h2>
      <Tabs
        tabs={LANGS.map((l) => ({ id: l, label: LANG_LABEL[l] }))}
        active={solutionLang}
        onChange={setSolutionLang}
        className="mb-3 px-0"
      />
      <CodeView code={problem.solutions[solutionLang]} lang={solutionLang} />
    </div>
  );
}
