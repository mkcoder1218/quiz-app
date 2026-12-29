import type { ReactNode } from 'react';

import styles from './MetricCard.module.css';

interface MetricCardProps {
  label: string;
  value: ReactNode;
  detail?: string;
}

export function MetricCard({ label, value, detail }: MetricCardProps) {
  return (
    <div className={styles.card}>
      <span className={styles.label}>{label}</span>
      <strong className={styles.value}>{value}</strong>
      {detail && <span className={styles.detail}>{detail}</span>}
    </div>
  );
}
