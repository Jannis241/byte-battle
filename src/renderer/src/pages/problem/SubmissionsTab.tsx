import { useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../../core/lang';
import type { Lang, SubmissionDetail, SubmissionSummary } from '../../../../shared/api';
import { api, errorMessage } from '../../api';
import { Button, IconChevronLeft, VerdictText, cx, formatMemory, formatRuntime, timeAgo } from '../../components/ui';
import { CodeView } from './CodeView';
import { SubmissionView } from './SubmissionView';

export function SubmissionsTab({
  slug,
  refreshKey,
  onLoadCode,
}: {
  slug: string;
  refreshKey: number;
  onLoadCode: (lang: Lang, code: string) => void;
}) {
  const [list, setList] = useState<SubmissionSummary[] | null>(null);
  const [selected, setSelected] = useState<SubmissionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .listSubmissions(slug)
      .then((l) => alive && setList(l))
      .catch((e: unknown) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [slug, refreshKey]);

  if (error) return <div className="px-5 py-4 text-bad">{error}</div>;
  if (!list) return <div className="px-5 py-4 text-muted">Loading…</div>;

  if (selected) {
    return (
      <div className="px-5 py-4">
        <button type="button" onClick={() => setSelected(null)} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
          <IconChevronLeft /> All submissions
        </button>
        <SubmissionView s={selected} />
        <div className="mt-5 mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">Code</span>
          <Button onClick={() => onLoadCode(selected.lang, selected.code)} testId="load-submission">
            Load into editor
          </Button>
        </div>
        <CodeView code={selected.code} lang={selected.lang} />
      </div>
    );
  }

  if (list.length === 0) {
    return <div className="px-5 py-10 text-center text-muted" data-testid="no-submissions">No submissions yet.</div>;
  }

  return (
    <div className="px-3 py-3" data-testid="submissions">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="px-2 py-2 font-medium">Status</th>
            <th className="px-2 py-2 font-medium">Language</th>
            <th className="px-2 py-2 font-medium">Runtime</th>
            <th className="px-2 py-2 font-medium">Memory</th>
            <th className="px-2 py-2 text-right font-medium">When</th>
          </tr>
        </thead>
        <tbody>
          {list.map((s, i) => (
            <tr
              key={s.id}
              className={cx('cursor-pointer hover:bg-panel-3', i % 2 === 1 && 'bg-panel-2/60')}
              onClick={() => void api.getSubmission(s.id).then(setSelected)}
              data-testid={`submission-row-${i}`}
            >
              <td className="px-2 py-2">
                <VerdictText verdict={s.verdict} className="text-[13px]" />
                {s.verdict !== 'accepted' && s.verdict !== 'compile_error' && (
                  <span className="ml-1.5 text-xs text-faint">
                    {s.passed}/{s.total}
                  </span>
                )}
              </td>
              <td className="px-2 py-2 text-muted">{LANG_LABEL[s.lang]}</td>
              <td className="px-2 py-2 text-muted">{formatRuntime(s.runtimeMs)}</td>
              <td className="px-2 py-2 text-muted">{formatMemory(s.memoryKb)}</td>
              <td className="px-2 py-2 text-right text-xs text-faint">{timeAgo(s.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
