import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../data/db';
import { getEquipment, saveEquipment } from '../../data/repo';
import type { Equipment } from '../../domain/types';
import { Icon, type IconName } from '../kit/Icons';
import { PageHeader } from '../kit/PageHeader';
import { useSaver } from '../kit/useSaver';
import { BandsTab } from './BandsTab';
import { BarTab } from './BarTab';
import { DumbbellTab } from './DumbbellTab';
import { PlatesTab } from './PlatesTab';
import css from './equipment.module.css';

type Tab = 'plates' | 'bar' | 'bands' | 'dumbbell';
const TABS: { value: Tab; label: string; icon: IconName }[] = [
  { value: 'plates', label: '重量片', icon: 'plate' },
  { value: 'bar', label: '杠铃', icon: 'bar' },
  { value: 'bands', label: '弹力绳', icon: 'band' },
  { value: 'dumbbell', label: '哑铃', icon: 'db' },
];

export function EquipmentScreen() {
  const save = useSaver();
  const eq = useLiveQuery(() => getEquipment(db), []);
  const [tab, setTab] = useState<Tab>('plates');
  const onSave = (next: Equipment) => save(saveEquipment(db, next));
  return (
    <div className={css.screen} data-testid="screen-equipment">
      <PageHeader title="器械设置" />
      <div className={css.stabs} role="tablist">
        {TABS.map(t => (
          <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} className={`${css.stab} ${tab === t.value ? css.on : ''}`} onClick={() => setTab(t.value)}>
            <Icon name={t.icon} />{t.label}
          </button>
        ))}
      </div>
      {eq && tab === 'plates' && <PlatesTab eq={eq} onSave={onSave} />}
      {eq && tab === 'bar' && <BarTab eq={eq} onSave={onSave} />}
      {eq && tab === 'bands' && <BandsTab eq={eq} onSave={onSave} />}
      {eq && tab === 'dumbbell' && <DumbbellTab eq={eq} onSave={onSave} />}
    </div>
  );
}
