'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';

import styles from './page.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://quiz-app-api-yb4y.onrender.com/api';

type Category = { id: string; name: string; questionCount: number };
type GradingMode = 'self-review' | 'admin-review' | 'ai-score';
type Option = { id?: string; label: string; isCorrect: boolean };
type Question = {
  id: string;
  categoryId: string;
  categoryName: string;
  type: 'single-choice' | 'short-answer' | 'long-answer';
  prompt: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  config: { acceptedAnswers?: string[]; gradingMode?: GradingMode; modelAnswer?: string; rubric?: string };
  options: Option[];
};
type QuestionForm = {
  categoryId: string;
  type: Question['type'];
  prompt: string;
  explanation: string;
  difficulty: Question['difficulty'];
  points: number;
  acceptedAnswers: string;
  gradingMode: GradingMode;
  modelAnswer: string;
  rubric: string;
  options: Option[];
};

const emptyForm: QuestionForm = {
  categoryId: '', type: 'single-choice', prompt: '', explanation: '', difficulty: 'easy', points: 1,
  acceptedAnswers: '', gradingMode: 'self-review', modelAnswer: '', rubric: '',
  options: [{ label: '', isCorrect: true }, { label: '', isCorrect: false }, { label: '', isCorrect: false }],
};

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(() => typeof window === 'undefined' ? null : window.localStorage.getItem('quiz-admin-token'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [form, setForm] = useState<QuestionForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    void loadCategories(token);
    void loadQuestions(token, selectedCategory);
  }, [token, selectedCategory]);

  const categoryName = useMemo(() => categories.find((category) => category.id === form.categoryId)?.name, [categories, form.categoryId]);

  async function loadCategories(authToken: string) {
    const response = await fetch(`${API_URL}/admin/categories`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (response.ok) {
      const data = await response.json() as Category[];
      setCategories(data);
      setForm((current) => ({ ...current, categoryId: current.categoryId || data[0]?.id || '' }));
    }
  }

  async function loadQuestions(authToken: string, categoryId: string) {
    const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
    const response = await fetch(`${API_URL}/admin/questions${query}`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (response.ok) setQuestions(await response.json() as Question[]);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoginError('');
    const response = await fetch(`${API_URL}/admin/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!response.ok) { setLoginError('Invalid email or password.'); return; }
    const result = await response.json() as { accessToken: string };
    window.localStorage.setItem('quiz-admin-token', result.accessToken); setToken(result.accessToken);
  }

  function editQuestion(question: Question) {
    setEditingId(question.id);
    setForm({
      categoryId: question.categoryId, type: question.type, prompt: question.prompt, explanation: question.explanation,
      difficulty: question.difficulty, points: question.points, acceptedAnswers: question.config.acceptedAnswers?.join(', ') ?? '',
      gradingMode: question.config.gradingMode ?? 'self-review', modelAnswer: question.config.modelAnswer ?? '', rubric: question.config.rubric ?? '',
      options: question.options.length ? question.options.map(({ label, isCorrect }) => ({ label, isCorrect })) : emptyForm.options,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!token) return;
    setSaving(true); setMessage('');
    const payload = {
      categoryId: form.categoryId, type: form.type, prompt: form.prompt, explanation: form.explanation,
      difficulty: form.difficulty, points: form.points, gradingMode: form.gradingMode, modelAnswer: form.modelAnswer, rubric: form.rubric,
      acceptedAnswers: form.acceptedAnswers.split(',').map((answer) => answer.trim()).filter(Boolean),
      options: form.type === 'single-choice' ? form.options.map(({ label, isCorrect }) => ({ label, isCorrect })).filter((option) => option.label.trim()) : [],
    };
    const response = await fetch(`${API_URL}/admin/questions${editingId ? `/${editingId}` : ''}`, { method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
    setSaving(false);
    if (!response.ok) { setMessage((await response.json() as { message?: string }).message ?? 'Unable to save question.'); return; }
    setMessage(editingId ? 'Question updated.' : 'Question created.'); setEditingId(null); setForm({ ...emptyForm, categoryId: form.categoryId }); await loadQuestions(token, selectedCategory);
  }

  async function deleteQuestion(id: string) {
    if (!token || !window.confirm('Delete this question?')) return;
    const response = await fetch(`${API_URL}/admin/questions/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) { setQuestions((current) => current.filter((question) => question.id !== id)); setMessage('Question deleted.'); }
  }

  if (!token) return <main className={styles.authPage}><form className={styles.authCard} onSubmit={handleLogin}><Link className={styles.backLink} href="/">← Back to quiz</Link><p className={styles.kicker}>Quiz administration</p><h1>Welcome back.</h1><p className={styles.muted}>Sign in to manage categories and questions.</p><label>Email<input required value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="username" /></label><label>Password<input required value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="current-password" /></label>{loginError && <p className={styles.error}>{loginError}</p>}<button className={styles.primaryButton} type="submit">Sign in</button></form></main>;

  return <main className={styles.page}>
    <header className={styles.header}><div><Link className={styles.backLink} href="/">← Quiz home</Link><p className={styles.kicker}>Administration</p><h1>Question bank</h1><p className={styles.muted}>Create, edit, and remove questions for every category.</p></div><button className={styles.secondaryButton} type="button" onClick={() => { window.localStorage.removeItem('quiz-admin-token'); setToken(null); }}>Sign out</button></header>
    <div className={styles.layout}>
      <form className={styles.editorCard} onSubmit={saveQuestion}>
        <div className={styles.cardHeader}><div><h2>{editingId ? 'Edit question' : 'Create question'}</h2><p className={styles.muted}>{categoryName ?? 'Choose a category'}</p></div>{editingId && <button className={styles.textButton} type="button" onClick={() => { setEditingId(null); setForm({ ...emptyForm, categoryId: form.categoryId }); }}>Cancel</button>}</div>
        <label>Category<select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <div className={styles.twoColumns}><label>Question type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as Question['type'] })}><option value="single-choice">Single choice</option><option value="short-answer">Short answer</option><option value="long-answer">Long answer</option></select></label><label>Difficulty<select value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value as Question['difficulty'] })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label></div>
        <label>Prompt<textarea required value={form.prompt} onChange={(event) => setForm({ ...form, prompt: event.target.value })} rows={3} /></label><label>Explanation<textarea required value={form.explanation} onChange={(event) => setForm({ ...form, explanation: event.target.value })} rows={3} /></label><label>Points<input min={1} max={100} required type="number" value={form.points} onChange={(event) => setForm({ ...form, points: Number(event.target.value) })} /></label>
        {form.type === 'single-choice' ? <fieldset><legend>Answer options</legend>{form.options.map((option, index) => <div className={styles.optionRow} key={index}><input aria-label={`Option ${index + 1}`} value={option.label} onChange={(event) => setForm({ ...form, options: form.options.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) })} placeholder={`Option ${index + 1}`} /><label className={styles.radioLabel}><input checked={option.isCorrect} name="correct-option" onChange={() => setForm({ ...form, options: form.options.map((item, itemIndex) => ({ ...item, isCorrect: itemIndex === index })) })} type="radio" /> Correct</label></div>)}<button className={styles.textButton} type="button" onClick={() => setForm({ ...form, options: [...form.options, { label: '', isCorrect: false }] })}>+ Add option</button></fieldset> : form.type === 'short-answer' ? <label>Accepted answers <input required value={form.acceptedAnswers} onChange={(event) => setForm({ ...form, acceptedAnswers: event.target.value })} placeholder="Separate answers with commas" /></label> : <div className={styles.longAnswerConfig}><label>Grading mode<select value={form.gradingMode} onChange={(event) => setForm({ ...form, gradingMode: event.target.value as GradingMode })}><option value="self-review">Self-review (enabled)</option><option disabled value="admin-review">Admin review (coming soon)</option><option disabled value="ai-score">AI scoring (coming soon)</option></select></label><p className={styles.muted}>All grading modes are configured now. Only self-review is enabled in the player flow.</p><label>Model answer<textarea required value={form.modelAnswer} onChange={(event) => setForm({ ...form, modelAnswer: event.target.value })} placeholder="The ideal answer shown after submission" rows={4} /></label><label>Rubric<textarea required value={form.rubric} onChange={(event) => setForm({ ...form, rubric: event.target.value })} placeholder="What the player should look for when rating their answer" rows={4} /></label></div>}
        {message && <p className={styles.success}>{message}</p>}<button className={styles.primaryButton} disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Update question' : 'Create question'}</button>
      </form>
      <section className={styles.listCard}><div className={styles.cardHeader}><div><h2>Questions</h2><p className={styles.muted}>{questions.length} shown</p></div><select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div><div className={styles.questionList}>{questions.map((question) => <article className={styles.questionItem} key={question.id}><div><span className={styles.badge}>{question.categoryName} · {question.type}</span><h3>{question.prompt}</h3><p>{question.explanation}</p></div><div className={styles.itemActions}><button className={styles.textButton} type="button" onClick={() => editQuestion(question)}>Edit</button><button className={styles.deleteButton} type="button" onClick={() => void deleteQuestion(question.id)}>Delete</button></div></article>)}{questions.length === 0 && <p className={styles.empty}>No questions found.</p>}</div></section>
    </div>
  </main>;
}
