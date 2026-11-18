import { toRef } from '../../domain/bands';
import { makeBandLoad } from '../../domain/load';
import { fmt } from '../../domain/num';
import type { BandRef, Equipment, Load } from '../../domain/types';
import { BandDots } from '../kit/BandDots';
import { BandPill } from '../kit/BandPill';
import css from './load.module.css';

/** 弹力绳：几根按颜色画成大按钮，可多选；下面一排“用过的组合” */
export function BandPanel({ load, eq, history, onLoad, assist }: {
  load: Load | null; eq: Equipment; history: BandRef[][]; onLoad: (load: Load) => void; assist?: boolean;
}) {
  const chosen = load && load.kind === 'band' ? load.bands : [];
  const ids = new Set(chosen.map(b => b.id));
  const toggle = (id: string) => {
    const keep = chosen.filter(b => b.id !== id && eq.bands.some(x => x.id === b.id));
    const band = eq.bands.find(b => b.id === id);
    onLoad(makeBandLoad(ids.has(id) || !band ? keep : [...keep, toRef(band)]));
  };
  const apply = (combo: BandRef[]) => {
    onLoad(makeBandLoad(combo.flatMap(c => {
      const now = eq.bands.find(b => b.id === c.id);
      return now ? [toRef(now)] : [];
    })));
  };
  const sorted = [...chosen].sort((a, b) => b.weight - a.weight);
  return (
    <div className={css.bandBody}>
      <div className={css.bts} style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(eq.bands.length, 1), 6)}, minmax(0, 1fr))` }}>
        {eq.bands.map(b => <BandPill key={b.id} band={b} selected={ids.has(b.id)} onToggle={() => toggle(b.id)} />)}
      </div>
      <div className={css.btot}>
        {sorted.length
          ? <span className={`num ${css.big2}`}>{`${fmt(load!.total)} 磅 = ${sorted.map(b => fmt(b.weight)).join(' + ')}`}</span>
          : <span className={css.ps}>还没选弹力绳</span>}
        {assist && <span className={css.assistNote}>辅助减重：拉力越小越难</span>}
      </div>
      {history.length > 0 && (
        <div className={css.combos}>
          <span className={css.k}>用过的组合</span>
          {history.map(c => {
            const label = [...c].sort((a, b) => b.weight - a.weight).map(b => fmt(b.weight)).join(' + ');
            return (
              <button key={c.map(b => b.id).join('|')} type="button" className={css.combo} aria-label={`用 ${label}`} onClick={() => apply(c)}>
                <BandDots bands={c} /><span className="num">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
