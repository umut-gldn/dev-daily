import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { useQuestions } from "../hooks/useQuestions";
import { formatPublished } from "../lib/format";
import { ALL, CategoryFilter } from "./CategoryFilter";
import { QuestionAnswer } from "./QuestionAnswer";
import { StatusMessage } from "./StatusMessage";

const QuestionRow = ({ question }) => {
  const { t, lang } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const answerId = `answer-${question.date}`;
  return (
    <li>
      <h2>
        <button
          type="button" className="question-row" onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen} aria-controls={isOpen ? answerId : undefined}
        >
          <time className="meta" dateTime={question.date}>{formatPublished(question.date, lang)}</time>
          <span className="category">{t.categories[question.category]}</span>
          <span className="question-text">{question[lang].question}</span>
          <span className="question-sign" aria-hidden="true">{isOpen ? "–" : "+"}</span>
        </button>
      </h2>
      {isOpen && <QuestionAnswer id={answerId} date={question.date} question={question} />}
    </li>
  );
};

export const QuestionsPage = () => {
  const { t } = useI18n();
  const { status, questions, retry } = useQuestions();
  const [filter, setFilter] = useState(ALL);

  useEffect(() => {
    document.title = `${t.questionsTitle} · Dev Daily`;
  }, [t]);

  if (!questions) return <StatusMessage status={status} onRetry={retry} />;

  const visible = questions.filter((question) => filter === ALL || question.category === filter);
  return (
    <main className="questions">
      <section className="intro">
        <div>
          <h1>{t.questionsTitle}</h1>
          <p>{t.questionsIntro}</p>
        </div>
      </section>
      <CategoryFilter value={filter} onChange={setFilter} />
      {visible.length === 0 && <p className="questions-empty">{questions.length === 0 ? t.noQuestionsYet : t.noQuestions}</p>}
      <ul>
        {visible.map((question) => <QuestionRow key={question.date} question={question} />)}
      </ul>
    </main>
  );
};
