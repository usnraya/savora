'use client';

import { SaveResult } from '@/components/learning/save-result';
import { sdLessons } from '@/lib/learning/sd-lessons';

import { useState, type FormEvent } from 'react';

const questions = sdLessons['bahasa-indonesia'].questions;

export default function Quiz() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const score = questions.filter((question, index) => answers[index] === question.correct).length;

  function checkAnswers(event: FormEvent<HTMLFormElement>) {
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
      <h2 id="latihan" className="text-2xl font-bold">Latihan ide pokok</h2>
      <p className="mt-2">Pilih satu jawaban untuk setiap soal, lalu periksa jawabanmu.</p>
      <form onSubmit={checkAnswers} className="mt-6 space-y-6" noValidate>
        {questions.map((question, index) => (
          <fieldset key={question.question} aria-describedby={submitted ? `feedback-${index}` : undefined} className="space-y-3">
            <legend className="font-bold">{index + 1}. {question.question}</legend>
            {question.options.map((option, optionIndex) => (
              <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] px-4 py-2">
                <input type="radio" name={`question-${index}`} value={optionIndex} checked={answers[index] === optionIndex} disabled={submitted} onChange={() => setAnswers({ ...answers, [index]: optionIndex })} className="h-5 w-5 accent-[#245EA8] focus-visible:outline-2 focus-visible:outline-offset-2" />
                <span>{option}</span>
              </label>
            ))}
            {submitted && <p id={`feedback-${index}`}>{answers[index] === question.correct ? 'Benar.' : `Belum tepat. Jawaban yang benar: ${question.options[question.correct]}.`} {question.explanation}</p>}
          </fieldset>
        ))}
        <div role="status" aria-live="polite">
          {message || (submitted ? `Hasil: ${score} dari ${questions.length} jawaban benar. Kamu bisa mencoba lagi.` : '')}
        </div>
        {submitted ? (
          <button type="button" onClick={reset} className="min-h-11 rounded-xl bg-[#245EA8] px-5 py-2 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4">Coba lagi</button>
        ) : (
          <button type="submit" className="min-h-11 rounded-xl bg-[#245EA8] px-5 py-2 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4">Periksa jawaban</button>
        )}
      </form>
      {submitted && <SaveResult id="bahasa-indonesia" answers={questions.map((_, index) => answers[index])} />}
    </section>
  );
}
