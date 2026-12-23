import { useState } from "react";
import { useI18n } from "../i18n";
import { Link, QUESTIONS_PATH } from "../router";
import { QuestionAnswer } from "./QuestionAnswer";

const ANSWER_ID = "daily-answer";

export const DailyQuestion = ({ date, question, stories }) => {
  const { t, lang } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const rank = stories.findIndex((story) => story.id === question.storyId) + 1;

  return (
    <section className="question">
      <div>
        <span className="kicker">{t.dailyQuestion}</span>
        <h2>{question[lang].question}</h2>
        <div className="question-actions">
          <button
            type="button" className="button-main" onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen} aria-controls={isOpen ? ANSWER_ID : undefined}
          >
            {isOpen ? t.hideAnswer : t.showAnswer}
          </button>
          <Link to={QUESTIONS_PATH} className="text-link">{t.earlierQuestions}</Link>
        </div>
      </div>
      {isOpen
        ? <QuestionAnswer id={ANSWER_ID} date={date} question={question} />
        : <p className="question-hint">{t.tryFirst} {rank > 0 && t.relatedRank(rank)}</p>}
    </section>
  );
};
