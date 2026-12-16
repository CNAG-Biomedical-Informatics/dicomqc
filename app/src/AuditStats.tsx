import React from 'react';
import {ChevronRight} from 'lucide-react';
import type {Job, Results} from './desktop';

type Segment = [string, number, string];
const format = (n: number) => n.toLocaleString();

export function Distribution({label, segments}: {label: string; segments: Segment[]}) {
  const total = segments.reduce((sum, [, count]) => sum + count, 0);
  return <section className="distribution" aria-label={label}>
    <h3>{label}</h3>
    <div className="stat-track" aria-hidden="true">
      {segments.map(([name, count, color]) => <i key={name} style={{flex: count, background: color}}/>)}
    </div>
    <div className="stat-legend">{segments.map(([name, count, color]) =>
      <span key={name} title={total ? `${(100 * count / total).toFixed(1)}%` : undefined}>
        <i style={{background: color}}/><strong>{format(count)}</strong> {name}
      </span>)}</div>
  </section>;
}

export function AuditStats({summary, results}: {summary: NonNullable<Job['summary']>; results: Results | null}) {
  const pairs = results?.comparison;
  const affected = results?.affected_files;
  const total = pairs?.manifest_pairs ?? summary.files_scanned + summary.skipped_files;
  if (!results || !total || (!pairs && affected == null)) return null;
  const segments: Segment[] = pairs ? [
    ['Both files read', pairs.readable_pairs, 'var(--accent)'],
    ['Missing or unreadable', total - pairs.readable_pairs, 'var(--warning)'],
  ] : [
    ['With findings', affected ?? 0, 'var(--warning)'],
    ['No findings', summary.files_scanned - (affected ?? 0), '#81918a'],
    ['Skipped', summary.skipped_files, 'var(--muted)'],
  ];
  let end = 0;
  const stops = segments.map(([, count, color]) => {
    const start = end;
    end += count * 100 / total;
    return `${color} ${start}% ${end}%`;
  });
  const severity: Segment[] = [['Errors', summary.errors, 'var(--error)'], ['Warnings', summary.warnings, 'var(--warning)']];
  if (summary.info) severity.push(['Information', summary.info, 'var(--example)']);
  return <section className="audit-overview" aria-label="Audit summary">
    <div className="coverage-ring" style={{background: `conic-gradient(${stops.join(',')})`}}>
      <div><strong>{format(total)}</strong>{pairs ? 'file pairs' : 'files'}</div>
    </div>
    <div className="coverage-key">{segments.map(([label, count, color]) =>
      <div key={label}><i style={{background: color}}/>{label}<strong>{format(count)}</strong></div>)}
      {pairs?.date_pairs_checked != null && <small>Valid dates: {format(pairs.date_pairs_checked)} pairs</small>}
    </div>
    {!!(summary.errors || summary.warnings || summary.info) &&
      <Distribution label="Findings by severity" segments={severity}/>}
  </section>;
}

type Issue = NonNullable<Results['groups']>[number];

function issueLabel({rule, keyword, message}: Issue) {
  const field = keyword?.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  if (rule.includes('.direct_phi.')) return `Possible identifier: ${field}`;
  if (rule.endsWith('.missing_candidate')) return 'Missing de-identified file';
  if (rule.endsWith('.missing_source')) return 'Missing original file';
  if (rule.endsWith('.inconsistent_pseudonym')) return 'One patient has different IDs';
  if (rule.endsWith('.pseudonym_collision')) return 'Different patients share an ID';
  if (rule.endsWith('.date_shift')) return 'Time between visits changed';
  if (rule.includes('.pseudonym_format.')) return `Unexpected format: ${field}`;
  if (rule.endsWith('.private_tags.present')) return 'Private tags present';
  if (rule.endsWith('.residual_PatientID')) return `Source patient ID found in ${field}`;
  if (rule.endsWith('.residual_AccessionNumber')) return `Source accession number found in ${field}`;
  return message;
}

export function IssueList({issues, total, select}: {issues: Issue[]; total: number; select: (index: number) => void}) {
  const max = Math.max(total, 1);
  return <div className="issue-list">
    {issues.map((issue, index) => <button key={index} onClick={() => select(index)}>
      <span className={`severity ${issue.severity}`}>{issue.severity}</span>
      <span>{issueLabel(issue)}</span>
      <span className="stat-track" aria-hidden="true"><i style={{width: `${Math.min(100, 100 * issue.files / max)}%`, background: `var(--${issue.severity}, var(--accent))`}}/></span>
      <strong>{format(issue.files)} {issue.files === 1 ? 'file' : 'files'}</strong><ChevronRight size={16}/>
    </button>)}
  </div>;
}
