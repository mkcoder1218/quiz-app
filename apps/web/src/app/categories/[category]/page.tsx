import Link from 'next/link';
import { notFound } from 'next/navigation';

import styles from './page.module.css';

const categories = {
  technology: {
    name: 'Technology',
    description: 'Programming, software, AI, and the web.',
    detail: 'Explore the ideas and tools shaping the digital world.',
    color: 'violet',
    icon: '</>',
  },
  science: {
    name: 'Science',
    description: 'Explore the world through physics, biology, and chemistry.',
    detail: 'Test your understanding of the world around you.',
    color: 'blue',
    icon: '✦',
  },
  history: {
    name: 'History',
    description: 'People, places, and moments that shaped our world.',
    detail: 'Travel through the events that made the world we know today.',
    color: 'amber',
    icon: '◈',
  },
  sports: {
    name: 'Sports',
    description: 'Test your knowledge across the world of competition.',
    detail: 'From legendary athletes to unforgettable moments.',
    color: 'green',
    icon: '↗',
  },
  'general-knowledge': {
    name: 'General knowledge',
    description: 'A little bit of everything for curious minds.',
    detail: 'A broad mix of questions to keep your curiosity moving.',
    color: 'rose',
    icon: '?',
  },
  business: {
    name: 'Business',
    description: 'Companies, markets, leadership, and entrepreneurship.',
    detail: 'Challenge yourself on the decisions and ideas behind business.',
    color: 'cyan',
    icon: '↗',
  },
} as const;

type CategorySlug = keyof typeof categories;

export function generateStaticParams() {
  return Object.keys(categories).map((category) => ({ category }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const selectedCategory = categories[category as CategorySlug];

  if (!selectedCategory) {
    notFound();
  }

  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link className={styles.brand} href="/" aria-label="Quiz home">
          <span className={styles.brandMark}>Q</span>
          <span>quiz</span>
        </Link>
        <Link className={styles.backLink} href="/">
          ← All categories
        </Link>
      </nav>

      <section className={styles.hero}>
        <div className={`${styles.categoryIcon} ${styles[selectedCategory.color]}`}>
          {selectedCategory.icon}
        </div>
        <p className={styles.eyebrow}>Category challenge</p>
        <h1>{selectedCategory.name}</h1>
        <p className={styles.description}>{selectedCategory.description}</p>
        <p className={styles.detail}>{selectedCategory.detail}</p>
        <button className={styles.primaryButton} type="button" disabled>
          Start quiz <span aria-hidden="true">→</span>
        </button>
        <p className={styles.comingSoon}>Quiz sessions are coming next.</p>
      </section>
    </main>
  );
}
