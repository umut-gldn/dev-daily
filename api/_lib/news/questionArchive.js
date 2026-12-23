import { listDates, listQuestions } from "./digestStore.js";

// Questions are kept longer than days, so old ones lose the link to their story
export const getQuestionArchive = async () => {
  const [questions, dates] = await Promise.all([listQuestions(), listDates()]);
  return questions.map((question) => (dates.includes(question.date) ? question : { ...question, storyId: null }));
};
