'use client';

import { SaveResult } from '@/components/learning/save-result';
import { sdLessons } from '@/lib/learning/sd-lessons';

import { useState } from 'react';

const questions = sdLessons['matematika'].questions;

export default function Quiz() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const score = questions.filter((question, index) => answers[index] === question.correct).length;

  function checkAnswers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Object.keys(answers).length !== questions.length) {
      setMessage('Pilih satu jawaban untuk setiap soal.');
      return;
    }
    setMessage('');
    setSubmitted(true);
  }

  function reset() {
    setAnswers({});
    setSubmitted(false);
    setMessage('');
  }

  return (
    <section aria-labelledby="latihan" className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
      <h2 id="latihan" className="text-2xl font-bold">Latihan pecahan dan persen</h2>
      <p className="mt-2">Pilih satu jawaban untuk setiap soal, lalu periksa jawabanmu.</p>
      <form onSubmit={checkAnswers} className="mt-6 space-y-6" noValidate>
        {questions.map((question, index) => (
          <fieldset key={question.question} className="space-y-2">
            <legend className="mb-2 font-bold">{index + 1}. {question.question}</legend>
            {question.options.map((option, optionIndex) => (
              <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-[#E2E8F0] px-3 py-2">
                <input type="radio" name={`question-${index}`} value={optionIndex} checked={answers[index] === optionIndex} disabled={submitted} onChange={() => setAnswers({ ...answers, [index]: optionIndex })} className="h-5 w-5 accent-[#1e5be0] focus-visible:outline-2 focus-visible:outline-offset-4" />
                {option}
              </label>
            ))}
            {submitted && <p><strong>{answers[index] === question.correct ? 'Benar.' : 'Belum tepat.'}</strong> {question.explanation}</p>}
          </fieldset>
        ))}
        <div aria-live="polite" aria-atomic="true">
          {message && <p className="font-semibold text-[#B91C1C]">{message}</p>}
          {submitted && <p className="font-bold">Hasil: {score} dari {questions.length} jawaban benar. Kamu bisa mencoba lagi.</p>}
        </div>
        {submitted ? (
          <button type="button" onClick={reset} className="min-h-11 rounded-lg bg-[#1e5be0] px-5 py-3 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4">Coba lagi</button>
        ) : (
          <button type="submit" className="min-h-11 rounded-lg bg-[#1e5be0] px-5 py-3 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4">Periksa jawaban</button>
        )}
      </form>
      {submitted && <SaveResult id="matematika" answers={questions.map((_, index) => answers[index])} />}
    </section>
  );
}
