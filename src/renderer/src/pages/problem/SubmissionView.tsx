import { LANG_LABEL } from '../../../../core/lang';
import type { CaseView, SubmissionDetail } from '../../../../shared/api';
import { ValueBox, VerdictText, formatMemory, formatRuntime, timeAgo } from '../../components/ui';
import { SubmissionAnalysis } from './SubmissionAnalysis';

export function CaseDetails({ c, testIdPrefix }: { c: CaseView; testIdPrefix: string }) {
  return (
    <div>
      {c.input.map((f) => (
        <ValueBox key={f.name} label={`${f.name} =`} value={f.value} testId={`${testIdPrefix}-input-${f.name}`} />
      ))}
      {c.stdout !== '' && <ValueBox label="Stdout" value={c.stdout} testId={`${testIdPrefix}-stdout`} />}
      {c.output !== undefined && (
        <ValueBox label="Output" value={c.output} tone={c.status === 'failed' ? 'bad' : undefined} testId={`${testIdPrefix}-output`} />
      )}
      <ValueBox label="Expected" value={c.expected} testId={`${testIdPrefix}-expected`} />
      {c.reason && c.status === 'failed' && <div className="mb-3 text-xs text-muted">{c.reason}</div>}
    </div>
  );
}

/** Result of one submission: verdict, statistics and the deciding case. */
export function SubmissionView({ s, analysis = true }: { s: SubmissionDetail; analysis?: boolean }) {
  const accepted = s.verdict === 'accepted';
  return (
    <div data-testid="submission-view">
      <div className="mb-1 flex items-baseline gap-3">
        <VerdictText verdict={s.verdict} className="text-xl" />
        <span className="text-sm text-muted" data-testid="submission-passed">
          {s.passed} / {s.total} testcases passed
        </span>
      </div>
      <div className="mb-4 text-xs text-faint">
        {LANG_LABEL[s.lang]} · submitted {timeAgo(s.createdAt)}
      </div>

      {accepted && (
        <div className="mb-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-panel-2 px-4 py-3">
            <div className="text-xs text-muted">Runtime</div>
            <div className="text-lg font-semibold" data-testid="submission-runtime">
              {formatRuntime(s.runtimeMs)}
            </div>
          </div>
          <div className="rounded-lg bg-panel-2 px-4 py-3">
            <div className="text-xs text-muted">Memory</div>
            <div className="text-lg font-semibold">{formatMemory(s.memoryKb)}</div>
          </div>
        </div>
      )}

      {accepted && analysis && <SubmissionAnalysis s={s} />}

      {s.compileOutput && <ValueBox label="Compiler output" wrap={false} value={s.compileOutput} tone="bad" testId="submission-compile" />}
      {s.message && !s.compileOutput && <ValueBox label="Message" wrap={false} value={s.message} tone="bad" testId="submission-message" />}
      {s.failedCase && (
        <div className="mt-2">
          <div className="mb-2 text-sm font-medium">{s.failedCase.status === 'failed' ? 'Failing test case' : 'Last executed test case'}</div>
          <CaseDetails c={s.failedCase} testIdPrefix="failed" />
        </div>
      )}
    </div>
  );
}
