/**
 * The KDC design-system components (port of design/ds bundle.js).
 * Server-safe: no hooks, so they render in server and client templates alike.
 */
import type { CSSProperties, ReactNode, MouseEventHandler } from 'react';
import { __A } from './runtime';

const cx = (...a: unknown[]) => a.filter(Boolean).join(' ');

type ButtonProps = {
  variant?: string;
  size?: string;
  onDeep?: boolean;
  href?: string;
  className?: string;
  style?: CSSProperties;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  children?: ReactNode;
  [k: string]: unknown;
};

export function Button({ variant = 'secondary', size = 'md', onDeep, href, className, style, type, disabled, onClick, children, ...rest }: ButtonProps) {
  const cls = cx('kdc-btn', 'kdc-btn-' + variant, size === 'sm' && 'kdc-btn-sm', onDeep && 'kdc-on-deep', className);
  const aria = Object.fromEntries(Object.entries(rest).filter(([k]) => k.startsWith('aria-') || k.startsWith('data-') || k === 'id' || k === 'title'));
  if (href) {
    return (
      <__A href={href} className={cls} style={style} onClick={onClick as MouseEventHandler<HTMLAnchorElement>} {...aria}>
        {children}
      </__A>
    );
  }
  return (
    <button type={type ?? 'button'} className={cls} style={style} disabled={Boolean(disabled)} onClick={onClick as MouseEventHandler<HTMLButtonElement>} {...aria}>
      {children}
    </button>
  );
}

const COAST: Record<string, string> = { west: 'West coast · Kalpitiya', east: 'East coast · Trincomalee' };

export function Badge({ tone = 'neutral', className, children, style }: { tone?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const label = children ?? COAST[tone] ?? '';
  return (
    <span className={cx('kdc-badge', 'kdc-badge-' + tone, className)} style={style}>
      {label}
    </span>
  );
}

type LogItem = { label: string; value: ReactNode };
export function DiveLog({ items, onDeep, className, style }: { items?: LogItem[]; onDeep?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <dl className={cx('kdc-log', onDeep && 'kdc-log-deep', className)} style={style}>
      {(items ?? []).map((it, i) => (
        <div key={i} className="kdc-log-item">
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const BUBBLES = [[36, 88, 12], [52, 64, 8], [44, 44, 6], [60, 26, 4], [150, 96, 10], [138, 70, 6], [156, 50, 4], [250, 84, 8], [262, 58, 5], [244, 36, 3]] as const;
function Bubbles() {
  return (
    <svg className="kdc-bubbles" viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {BUBBLES.map((b, i) => (
        <circle key={i} cx={b[0]} cy={b[1]} r={b[2]} />
      ))}
    </svg>
  );
}

type SiteProps = { name?: string; depth?: string; level?: string; entry?: string; image?: string; imageAlt?: string; href?: string; coast?: string; life?: string[]; className?: string; style?: CSSProperties };
export function DiveSiteCard(p: SiteProps) {
  const log: LogItem[] = [
    { label: 'Max depth', value: p.depth },
    { label: 'Level', value: p.level },
  ];
  if (p.entry) log.push({ label: 'Entry', value: p.entry });
  return (
    <article className={cx('kdc-site', p.className)} style={p.style}>
      <div className="kdc-site-media">
        {p.image ? (
          <img src={p.image} alt={p.imageAlt ?? ''} loading="lazy" />
        ) : (
          <Bubbles />
        )}
      </div>
      <div className="kdc-site-body">
        {p.coast ? <Badge tone={p.coast} /> : null}
        <h3 className="kdc-site-name">{p.href ? <__A href={p.href}>{p.name}</__A> : p.name}</h3>
        <DiveLog items={log} />
        {p.life && p.life.length ? (
          <p className="kdc-site-life">
            <span className="kdc-site-life-label">You might see </span>
            {p.life.join(' · ')}
          </p>
        ) : null}
      </div>
    </article>
  );
}

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
type CalRow = { name: string; coast: string; months: number[]; partial?: number[]; range: string };
const DEFAULT_ROWS: CalRow[] = [
  { name: 'Kalpitiya', coast: 'west', months: [11, 12, 1, 2, 3, 4], partial: [4], range: 'Nov – 10 Apr' },
  { name: 'Trincomalee', coast: 'east', months: [3, 4, 5, 6, 7, 8, 9, 10, 11], partial: [3, 11], range: '15 Mar – 30 Nov' },
];
export function SeasonCalendar({ rows, currentMonth, label, hideKey, className, style }: { rows?: CalRow[]; currentMonth?: number | string; label?: string; hideKey?: boolean; className?: string; style?: CSSProperties }) {
  const r = rows ?? DEFAULT_ROWS;
  const now = Number(currentMonth);
  return (
    <div className={cx('kdc-cal', className)} style={style} role="table" aria-label={label ?? 'Diving season by coast'}>
      <div className="kdc-cal-row kdc-cal-head" role="row">
        <span className="kdc-cal-label" role="columnheader">
          Centre
        </span>
        {MONTHS.map((m, i) => (
          <span key={i} role="columnheader" aria-label={MONTH_NAMES[i]} className={cx('kdc-cal-m', now === i + 1 && 'kdc-cal-now')}>
            {m}
          </span>
        ))}
      </div>
      {r.map((row, ri) => (
        <div key={ri} className="kdc-cal-row" role="row">
          <span className="kdc-cal-label" role="rowheader">
            <span className="kdc-cal-name">{row.name}</span>
            <span className="kdc-cal-range">{(row.coast === 'west' ? 'West · ' : row.coast === 'east' ? 'East · ' : '') + row.range}</span>
          </span>
          {MONTHS.map((_, i) => {
            const on = row.months.includes(i + 1);
            const part = on && (row.partial ?? []).includes(i + 1);
            return (
              <span
                key={i}
                role="cell"
                aria-label={MONTH_NAMES[i] + (on ? (part ? ': part of the month' : ': in season') : ': closed')}
                className={cx('kdc-cal-c', on && 'kdc-cal-on kdc-cal-' + row.coast, part && 'kdc-cal-part')}
              />
            );
          })}
        </div>
      ))}
      {hideKey ? null : (
        <p className="kdc-cal-key">
          <span>Full bar: in season</span>
          <span>Thin bar: open part of the month</span>
        </p>
      )}
    </div>
  );
}

export function ReviewQuote({ quote, name, source, className }: { quote: string; name: string; source?: string; className?: string }) {
  return (
    <figure className={cx('kdc-quote', className)}>
      <blockquote>
        <p>{'“' + quote + '”'}</p>
      </blockquote>
      <figcaption>
        <span className="kdc-quote-name">{name}</span>
        {source ? <span className="kdc-quote-src">{source}</span> : null}
      </figcaption>
    </figure>
  );
}
export { MobileMenu } from './mobile-menu';
