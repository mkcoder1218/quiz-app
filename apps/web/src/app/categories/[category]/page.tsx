'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { MetricCard } from '../../../components/ui/MetricCard';
import styles from './page.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://quiz-app-api-yb4y.onrender.com/api';
const categories = {
  technology: { name: 'Technology', description: 'Programming, software, AI, and the web.', color: 'violet', icon: '</>' },
  science: { name: 'Science', description: 'Explore the world through physics, biology, and chemistry.', color: 'blue', icon: '✦' },
  history: { name: 'History', description: 'People, places, and moments that shaped our world.', color: 'amber', icon: '◈' },
  sports: { name: 'Sports', description: 'Test your knowledge across the world of competition.', color: 'green', icon: '↗' },
  'general-knowledge': { name: 'General knowledge', description: 'A little bit of everything for curious minds.', color: 'rose', icon: '?' },
  business: { name: 'Business', description: 'Companies, markets, leadership, and entrepreneurship.', color: 'cyan', icon: '↗' },
} as const;

type Question = { id: string; type: 'single-choice' | 'short-answer' | 'long-answer'; prompt: string; points: number; options: Array<{ id: string; label: string }> };
type QuizStart = { attemptId: string; question: Question; totalQuestions: number; maxScore: number };
type Feedback = { questionId: string; correct: boolean; score: number; explanation: string; isComplete: boolean; totalScore: number; maxScore: number; nextQuestion: Question | null; requiresSelfRating?: boolean; modelAnswer?: string; rubric?: string };

export default function CategoryPage() {
  const params = useParams<{ category: string }>();
  const category = categories[params.category as keyof typeof categories];
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [maxScore, setMaxScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (category) void startQuiz(); }, [category]);

  async function startQuiz() {
    setLoading(true); setError('');
    try {
      const response = await fetch(`${API_URL}/quizzes/start`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ categorySlug: params.category }) });
      if (!response.ok) throw new Error('Unable to start this quiz.');
      const result = await response.json() as QuizStart;
      setAttemptId(result.attemptId); setQuestion(result.question); setFeedback(null); setAnswer(''); setTotalQuestions(result.totalQuestions); setAnsweredQuestions(0); setCorrectAnswers(0); setTotalScore(0); setMaxScore(result.maxScore);
    } catch (startError) { setError(startError instanceof Error ? startError.message : 'Unable to start this quiz.'); }
    finally { setLoading(false); }
  }

  async function submitAnswer() {
    if (!attemptId || !question || !answer.trim() || submitting) return;
    setSubmitting(true); setError('');
    try {
      const response = await fetch(`${API_URL}/quizzes/${attemptId}/answers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: question.id, response: question.type === 'single-choice' ? { optionId: answer } : { text: answer } }) });
      if (!response.ok) { const body = await response.json() as { message?: string }; throw new Error(body.message ?? 'Unable to submit your answer.'); }
      const result = await response.json() as Feedback;
      setFeedback(result); setTotalScore(result.totalScore); setMaxScore(result.maxScore);
      if (!result.requiresSelfRating) { setAnsweredQuestions((current) => current + 1); setCorrectAnswers((current) => current + (result.correct ? 1 : 0)); }
    } catch (submitError) { setError(submitError instanceof Error ? submitError.message : 'Unable to submit your answer.'); }
    finally { setSubmitting(false); }
  }

  async function rateSelfReview(rating: 'full' | 'partial' | 'none') {
    if (!attemptId || !question || submitting) return;
    setSubmitting(true); setError('');
    try {
      const response = await fetch(`${API_URL}/quizzes/${attemptId}/answers/${question.id}/self-rate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating }) });
      if (!response.ok) { const body = await response.json() as { message?: string }; throw new Error(body.message ?? 'Unable to save your self-rating.'); }
      const result = await response.json() as Feedback;
      setFeedback(result); setAnsweredQuestions((current) => current + 1); setCorrectAnswers((current) => current + (result.correct ? 1 : 0)); setTotalScore(result.totalScore); setMaxScore(result.maxScore);
    } catch (rateError) { setError(rateError instanceof Error ? rateError.message : 'Unable to save your self-rating.'); }
    finally { setSubmitting(false); }
  }

  function continueQuiz() {
    if (!feedback || feedback.isComplete) return;
    setQuestion(feedback.nextQuestion); setFeedback(null); setAnswer('');
  }

  if (!category) return <main className={styles.page}><section className={styles.center}><h1>Category not found</h1><Link href="/">Back to categories</Link></section></main>;
  const progress = totalQuestions ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;
  const accuracy = answeredQuestions ? Math.round((correctAnswers / answeredQuestions) * 100) : 0;
  const currentQuestion = feedback?.isComplete ? totalQuestions : Math.min(answeredQuestions + 1, totalQuestions);

  return <main className={styles.page}><nav className={styles.nav} aria-label="Main navigation"><Link className={styles.brand} href="/" aria-label="Quiz home"><span className={styles.brandMark}>Q</span><span>quiz</span></Link><Link className={styles.backLink} href="/">← All categories</Link></nav><section className={styles.quizShell}><div className={`${styles.categoryIcon} ${styles[category.color]}`}>{category.icon}</div><p className={styles.eyebrow}>{feedback ? 'Answer review' : 'Category challenge'}</p><h1>{category.name}</h1><p className={styles.description}>{category.description}</p>{loading ? <div className={styles.status}>Preparing your questions…</div> : error ? <div className={styles.status}><p>{error}</p><Button onClick={() => void startQuiz()}>Try again</Button></div> : <div className={styles.quizLayout}>
    <aside className={styles.scoreboard} aria-label="Live scoreboard"><div className={styles.scoreboardHeader}><div><p className={styles.panelEyebrow}>Live scoreboard</p><h2>Your progress</h2></div><span className={styles.liveBadge}>Live</span></div><div className={styles.scoreValue}><span>Current score</span><strong>{totalScore}<small> / {maxScore}</small></strong></div><div className={styles.progressBlock}><div className={styles.progressMeta}><span>Question {currentQuestion} of {totalQuestions}</span><span>{progress}%</span></div><div className={styles.progressTrack} role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div></div><div className={styles.metricsGrid}><MetricCard label="Answered" value={`${answeredQuestions}/${totalQuestions}`} /><MetricCard label="Correct" value={correctAnswers} /><MetricCard label="Accuracy" value={`${accuracy}%`} /></div></aside>
    <div className={styles.questionColumn}>{feedback ? <div className={styles.feedback}>{feedback.requiresSelfRating ? <><div className={styles.reviewNotice}><strong>Compare your answer</strong><span>Read the model answer and rubric, then rate your response.</span></div><div className={styles.modelAnswer}><span>Model answer</span><p>{feedback.modelAnswer}</p></div><div className={styles.rubric}><span>Self-review rubric</span><p>{feedback.rubric}</p></div><div className={styles.ratingActions}><Button disabled={submitting} onClick={() => void rateSelfReview('full')}>I fully answered it</Button><Button variant="secondary" disabled={submitting} onClick={() => void rateSelfReview('partial')}>Partially answered</Button><Button variant="secondary" disabled={submitting} onClick={() => void rateSelfReview('none')}>Need to review</Button></div></> : <><div className={feedback.correct ? styles.feedbackCorrect : styles.feedbackIncorrect}>{feedback.correct ? 'Correct' : 'Not quite'} <strong>+{feedback.score} pts</strong></div><p className={styles.explanation}>{feedback.explanation}</p>{feedback.isComplete ? <div className={styles.result}><span>Quiz complete</span><strong>{feedback.totalScore} / {feedback.maxScore}</strong><p>{correctAnswers} of {totalQuestions} answers correct · {accuracy}% accuracy</p><Button onClick={() => void startQuiz()}>Play again</Button></div> : <Button onClick={continueQuiz}>Next question <span aria-hidden="true">→</span></Button>}</>}</div> : question ? <div className={styles.questionCard}><div className={styles.questionMeta}><span>Question {currentQuestion}</span><span>{question.points} {question.points === 1 ? 'point' : 'points'}</span></div><h2>{question.prompt}</h2>{question.type === 'single-choice' ? <div className={styles.options}>{question.options.map((option) => <Button key={option.id} variant="option" className={answer === option.id ? styles.selectedOption : ''} onClick={() => setAnswer(option.id)}>{option.label}<span aria-hidden="true">{answer === option.id ? '✓' : '○'}</span></Button>)}</div> : <textarea className={styles.answerInput} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={question.type === 'long-answer' ? 'Write your answer in detail…' : 'Type your answer…'} rows={question.type === 'long-answer' ? 8 : 4} />}{question.type === 'short-answer' && <p className={styles.answerHint}>Answers are matched without worrying about capitalization.</p>}{question.type === 'long-answer' && <p className={styles.answerHint}>After submitting, compare your response with the model answer and rubric.</p>}<Button disabled={!answer.trim() || submitting} onClick={() => void submitAnswer()}>{submitting ? 'Checking…' : 'Submit answer'} <span aria-hidden="true">→</span></Button></div> : null}</div>
  </div>}</section></main>;
}
