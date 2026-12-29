import type { QuizCategory } from '@org/domain';
import Link from 'next/link';

import styles from './page.module.css';

const categories: readonly QuizCategory[] = [
  { id: 'technology', name: 'Technology', description: 'Programming, software, AI, and the web.', questionCount: 248, color: 'violet', icon: '</>' },
  { id: 'science', name: 'Science', description: 'Explore the world through physics, biology, and chemistry.', questionCount: 186, color: 'blue', icon: '✦' },
  { id: 'history', name: 'History', description: 'People, places, and moments that shaped our world.', questionCount: 164, color: 'amber', icon: '◈' },
  { id: 'sports', name: 'Sports', description: 'Test your knowledge across the world of competition.', questionCount: 132, color: 'green', icon: '↗' },
  { id: 'general-knowledge', name: 'General knowledge', description: 'A little bit of everything for curious minds.', questionCount: 312, color: 'rose', icon: '?' },
  { id: 'business', name: 'Business', description: 'Companies, markets, leadership, and entrepreneurship.', questionCount: 94, color: 'cyan', icon: '↗' },
];

export default function Index() {
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link className={styles.brand} href="/" aria-label="Quiz home"><span className={styles.brandMark}>Q</span><span>quiz</span></Link>
        <div className={styles.navLinks}><a className={styles.activeNavLink} href="#categories">Explore</a><a href="#leaderboard">Leaderboard</a></div>
        <button className={styles.signInButton} type="button">Sign in</button>
      </nav>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Learn something new every day</p>
          <h1>Curiosity is your<span>superpower.</span></h1>
          <p className={styles.heroDescription}>Choose a category, challenge yourself, and see how you stack up. Every answer teaches you something new.</p>
          <div className={styles.heroActions}><a className={styles.primaryButton} href="#categories">Explore categories <span aria-hidden="true">→</span></a><a className={styles.secondaryButton} href="#leaderboard">View leaderboard</a></div>
        </div>
        <div className={styles.heroArtwork} aria-hidden="true"><div className={`${styles.orbit} ${styles.orbitOne}`} /><div className={`${styles.orbit} ${styles.orbitTwo}`} /><div className={styles.heroBadge}>100%</div><div className={styles.heroCard}><span className={styles.heroCardLabel}>Your next challenge</span><strong>Ready when you are.</strong><div className={styles.heroCardProgress}><span /><span /><span /><span /><span /></div></div><span className={`${styles.floatingDot} ${styles.dotOne}`} /><span className={`${styles.floatingDot} ${styles.dotTwo}`} /><span className={`${styles.floatingDot} ${styles.dotThree}`} /></div>
      </section>
      <section className={styles.contentSection} id="categories">
        <div className={styles.sectionHeading}><div><p className={styles.sectionKicker}>Find your lane</p><h2>Explore categories</h2></div><p>Pick a topic and make every question count.</p></div>
        <div className={styles.categoryGrid}>{categories.map((category) => <a className={styles.categoryCard} href={`/categories/${category.id}`} key={category.id}><div className={`${styles.categoryIcon} ${styles[category.color]}`}>{category.icon}</div><div className={styles.categoryCardBody}><div className={styles.categoryTitleRow}><h3>{category.name}</h3><span aria-hidden="true">↗</span></div><p>{category.description}</p><span className={styles.questionCount}>{category.questionCount} questions</span></div></a>)}</div>
      </section>
      <section className={styles.leaderboardPreview} id="leaderboard"><div><p className={styles.sectionKicker}>The friendly competition</p><h2>See how you stack up.</h2><p>Take a quiz, earn points, and climb the leaderboard.</p></div><div className={styles.scoreRows}><div className={styles.scoreRow}><span className={styles.rank}>01</span><span className={`${styles.avatar} ${styles.avatarPurple}`}>M</span><span className={styles.playerName}>Maya R.</span><strong>2,840 pts</strong></div><div className={styles.scoreRow}><span className={styles.rank}>02</span><span className={`${styles.avatar} ${styles.avatarYellow}`}>D</span><span className={styles.playerName}>Daniel K.</span><strong>2,610 pts</strong></div><div className={styles.scoreRow}><span className={styles.rank}>03</span><span className={`${styles.avatar} ${styles.avatarBlue}`}>A</span><span className={styles.playerName}>Amina T.</span><strong>2,420 pts</strong></div></div></section>
      <footer className={styles.footer}><span>quiz — learn, play, grow.</span><span>More categories coming soon.</span></footer>
    </main>
  );
}
