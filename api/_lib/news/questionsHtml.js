import { escapeUTF8 as escape } from "entities";
import { fillTemplate } from "../pageTemplate.js";

const TITLE = "Backend mülakat soruları";
const DESCRIPTION = "Java, Spring, veritabanı, mimari ve DevOps konularında her sabah yeni bir mülakat sorusu ve kısa cevabı.";

const buildBody = (questions) => `<main>
      <h1>${TITLE}</h1><p>${DESCRIPTION}</p>
      ${questions.map(({ tr }) => `<h2>${escape(tr.question)}</h2><p>${escape(tr.answer)}</p><p>${escape(tr.extra)}</p>`).join("\n      ")}
      <p><a href="/">Dev Daily</a></p>
    </main>`;

export const buildQuestionsHtml = (page, { questions, siteUrl }) =>
  fillTemplate(page, {
    meta: { siteUrl, path: "/sorular", type: "website", title: TITLE, description: DESCRIPTION },
    body: buildBody(questions),
    data: { id: "initial-questions", value: questions },
  });
