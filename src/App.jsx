import { ThemeProvider } from "./theme";
import { I18nProvider } from "./i18n";
import { RouterProvider, useRoute } from "./router";
import { Header } from "./components/Header";
import { HomePage } from "./components/HomePage";
import { QuestionsPage } from "./components/QuestionsPage";
import { StoryPage } from "./components/StoryPage";
import { Footer } from "./components/Footer";

const AppContent = () => {
  const route = useRoute();
  return (
    <div className="page">
      <Header />
      {route.name === "story" && <StoryPage date={route.date} id={route.id} />}
      {route.name === "questions" && <QuestionsPage />}
      {route.name === "home" && <HomePage date={route.date} />}
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <RouterProvider>
          <AppContent />
        </RouterProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
