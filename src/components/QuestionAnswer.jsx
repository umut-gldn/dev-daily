import { useI18n } from "../i18n";
import { Link, storyPath } from "../router";

export const QuestionAnswer = ({ id, date, question }) => {
  const { t, lang } = useI18n();
  const { answer, extra, storyTitle } = question[lang];
  return (
    <div className="answer" id={id}>
      <h3>{t.shortAnswer}</h3>
      <p>{answer}</p>
      <h3>{t.extraAnswer}</h3>
      <p>{extra}</p>
      <p className="meta">
        {t.answerNote}
        {question.storyId && storyTitle && <> {t.relatedStory} <Link to={storyPath(date, question.storyId)}>{storyTitle}</Link></>}
      </p>
    </div>
  );
};
