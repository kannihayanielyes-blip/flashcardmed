"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  Layers,
  ListChecks,
  RotateCcw,
  Shuffle,
  X,
} from "lucide-react";
import type { Course, Flashcard, Qcm, Summary } from "@/lib/types";

type Mode = "flashcards" | "qcm";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function StudySession({
  course,
  flashcards,
  qcms,
  summary,
  initialMode,
}: {
  course: Pick<Course, "id" | "title">;
  flashcards: Flashcard[];
  qcms: Qcm[];
  summary: Summary | null;
  initialMode: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [deck, setDeck] = useState<Flashcard[]>(flashcards);
  const [quiz, setQuiz] = useState<Qcm[]>(qcms);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // État QCM
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [validated, setValidated] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const items = mode === "flashcards" ? deck : quiz;
  const total = items.length;

  function restart(newMode: Mode, shuffled = false) {
    setMode(newMode);
    setIndex(0);
    setFlipped(false);
    setSelected(new Set());
    setValidated(false);
    setScore(0);
    setFinished(false);
    if (shuffled) {
      setDeck(shuffle(flashcards));
      setQuiz(shuffle(qcms));
    } else {
      setDeck(flashcards);
      setQuiz(qcms);
    }
  }

  function go(delta: number) {
    setFlipped(false);
    setSelected(new Set());
    setValidated(false);
    setIndex((i) => Math.min(Math.max(i + delta, 0), total - 1));
  }

  function toggleOption(i: number) {
    if (validated) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function validateQcm(q: Qcm) {
    if (selected.size === 0) return;
    setValidated(true);
    const correct = new Set(q.correct_indices);
    const good =
      selected.size === correct.size &&
      [...selected].every((i) => correct.has(i));
    if (good) setScore((s) => s + 1);
  }

  function nextQcm() {
    if (index + 1 >= total) {
      setFinished(true);
    } else {
      go(1);
    }
  }

  const card = mode === "flashcards" ? deck[index] : null;
  const qcm = mode === "qcm" ? quiz[index] : null;
  const progressPct = useMemo(
    () => (total > 0 ? Math.round(((index + 1) / total) * 100) : 0),
    [index, total]
  );

  return (
    <div className="flex min-h-dvh flex-col pb-24">
      <header className="glass sticky top-3 z-40 mx-3 flex items-center gap-3 rounded-full px-4 py-2.5 sm:mx-auto sm:w-full sm:max-w-2xl">
        <Link
          href={`/courses/${course.id}`}
          aria-label="Retour au cours"
          className="pressable glass-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold tracking-tight">
          {course.title}
        </span>
        <button
          type="button"
          onClick={() => restart(mode, true)}
          aria-label="Mélanger et recommencer"
          className="pressable glass-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
        >
          <Shuffle className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Sélecteur de mode */}
      <div className="mx-auto mt-5 w-full max-w-2xl px-4">
        <div className="glass flex rounded-full p-1">
          {(
            [
              { id: "flashcards" as Mode, label: "Flashcards", icon: Layers, n: deck.length },
              { id: "qcm" as Mode, label: "QCM", icon: ListChecks, n: quiz.length },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => restart(t.id)}
              className={`pressable flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[14px] font-semibold transition ${
                mode === t.id
                  ? "bg-white text-ink shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <t.icon className="h-4 w-4" aria-hidden="true" />
              {t.label} ({t.n})
            </button>
          ))}
        </div>

        {/* Barre de progression */}
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/8">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${finished ? 100 : progressPct}%` }}
          />
        </div>
        <p className="mt-2 text-center text-[13px] text-ink-soft">
          {finished ? "Terminé" : `${index + 1} / ${total}`}
        </p>
      </div>

      <main className="mx-auto mt-4 flex w-full max-w-2xl flex-1 flex-col px-4">
        {total === 0 ? (
          <div className="glass rise flex flex-col items-center rounded-[28px] p-10 text-center">
            <p className="text-[16px] font-semibold">Rien à réviser ici</p>
            <p className="mt-2 text-[14px] text-ink-soft">
              Retourne sur la page du cours pour générer des{" "}
              {mode === "flashcards" ? "flashcards" : "QCM"}.
            </p>
          </div>
        ) : finished && mode === "qcm" ? (
          <div className="glass-strong rise flex flex-col items-center rounded-[28px] p-10 text-center">
            <p className="text-[15px] text-ink-soft">Score final</p>
            <p className="mt-2 text-5xl font-bold tracking-tight">
              {score}
              <span className="text-2xl font-semibold text-ink-soft"> / {total}</span>
            </p>
            <p className="mt-3 text-[15px] text-ink-soft">
              {score === total
                ? "Parfait, cours maîtrisé."
                : score >= total / 2
                  ? "Bien ! Encore un passage sur les erreurs."
                  : "Courage — refais une session pour ancrer le cours."}
            </p>
            <button
              type="button"
              onClick={() => restart("qcm", true)}
              className="pressable mt-6 flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-[15px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Recommencer
            </button>
          </div>
        ) : mode === "flashcards" && card ? (
          <>
            {/* Carte à retourner */}
            <div className="flip-scene rise flex-1">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                aria-label={flipped ? "Voir la question" : "Voir la réponse"}
                aria-pressed={flipped}
                className="block h-full min-h-[320px] w-full cursor-pointer text-left"
              >
                <div className={`flip-card relative h-full min-h-[320px] w-full ${flipped ? "flipped" : ""}`}>
                  <div className="flip-face glass-strong absolute inset-0 flex flex-col rounded-[28px] p-7">
                    <span className="text-[12px] font-semibold uppercase tracking-widest text-ink-soft">
                      Question
                    </span>
                    <p className="mt-4 text-[19px] font-medium leading-relaxed">
                      {card.question}
                    </p>
                    <span className="mt-auto text-center text-[13px] text-ink-soft">
                      Toucher pour retourner
                    </span>
                  </div>
                  <div className="flip-face flip-back glass-strong absolute inset-0 flex flex-col rounded-[28px] border-accent/30 p-7">
                    <span className="text-[12px] font-semibold uppercase tracking-widest text-accent">
                      Réponse
                    </span>
                    <p className="mt-4 overflow-y-auto text-[17px] leading-relaxed">
                      {card.answer}
                    </p>
                    {card.cross_validated && (
                      <span className="mt-auto self-center rounded-full bg-green-100 px-3 py-1 text-[11px] font-semibold text-green-700">
                        Validée par 2 IA
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </div>

            {/* Navigation */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => go(-1)}
                disabled={index === 0}
                className="pressable glass flex h-12 w-12 items-center justify-center rounded-full text-ink transition disabled:opacity-40"
                aria-label="Carte précédente"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="pressable glass-strong flex-1 rounded-full py-3 text-[15px] font-semibold transition"
              >
                {flipped ? "Voir la question" : "Retourner"}
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                disabled={index + 1 >= total}
                className="pressable glass flex h-12 w-12 items-center justify-center rounded-full text-ink transition disabled:opacity-40"
                aria-label="Carte suivante"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : qcm ? (
          <div className="rise">
            <div className="glass-strong rounded-[28px] p-6">
              <span className="text-[12px] font-semibold uppercase tracking-widest text-ink-soft">
                Question {index + 1}
              </span>
              <p className="mt-3 text-[18px] font-medium leading-relaxed">
                {qcm.question}
              </p>
              <p className="mt-1 text-[13px] text-ink-soft">
                {qcm.correct_indices.length > 1
                  ? "Plusieurs réponses possibles"
                  : "Une seule bonne réponse"}
              </p>

              <ul className="mt-5 space-y-2">
                {qcm.options.map((opt, i) => {
                  const isSelected = selected.has(i);
                  const isCorrect = qcm.correct_indices.includes(i);
                  let cls =
                    "glass border-transparent text-ink hover:border-accent/30";
                  if (isSelected && !validated) cls = "border-accent bg-accent/10 text-ink";
                  if (validated && isCorrect) cls = "border-green-500 bg-green-50 text-green-900";
                  if (validated && isSelected && !isCorrect)
                    cls = "border-red-400 bg-red-50 text-red-900";
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => toggleOption(i)}
                        disabled={validated}
                        aria-pressed={isSelected}
                        className={`pressable flex w-full items-center gap-3 rounded-[18px] border-2 px-4 py-3.5 text-left text-[15px] transition ${cls} disabled:cursor-default`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                            validated && isCorrect
                              ? "border-green-500 bg-green-500 text-white"
                              : validated && isSelected && !isCorrect
                                ? "border-red-400 bg-red-400 text-white"
                                : isSelected
                                  ? "border-accent bg-accent text-white"
                                  : "border-black/20"
                          }`}
                        >
                          {validated && isCorrect && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          {validated && isSelected && !isCorrect && <X className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {validated && qcm.explanation && (
                <div className="mt-4 rounded-2xl bg-accent/8 px-4 py-3">
                  <p className="text-[13px] font-semibold text-accent-deep">
                    Explication
                  </p>
                  <p className="mt-1 text-[14px] leading-relaxed">{qcm.explanation}</p>
                </div>
              )}
            </div>

            <div className="mt-4">
              {!validated ? (
                <button
                  type="button"
                  onClick={() => validateQcm(qcm)}
                  disabled={selected.size === 0}
                  className="pressable w-full rounded-full bg-accent py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep disabled:opacity-50"
                >
                  Valider
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextQcm}
                  className="pressable w-full rounded-full bg-accent py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep"
                >
                  {index + 1 >= total ? "Voir le score" : "Question suivante"}
                </button>
              )}
            </div>
          </div>
        ) : null}
      </main>

      {/* Fiche de synthèse consultable pendant la révision (nouvel onglet :
          la session de révision reste ouverte en arrière-plan) */}
      {summary && (
        <Link
          href={`/courses/${course.id}/fiche`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ouvrir la fiche de synthèse dans un nouvel onglet"
          className="pressable glass-strong fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-[14px] font-semibold shadow-xl shadow-black/10"
        >
          <BookOpenCheck className="h-4 w-4 text-accent" aria-hidden="true" />
          Fiche
        </Link>
      )}
    </div>
  );
}
