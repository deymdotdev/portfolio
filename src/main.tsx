import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Frame } from "./components/Frame";
import { caseStudyPath, projects } from "./content/projects";
import { CaseStudyPage } from "./pages/CaseStudyPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import "virtual:font-fallbacks.css";
import "./index.css";

const router = createBrowserRouter([
  {
    element: <Frame />,
    children: [
      { index: true, element: <HomePage /> },
      // One route for each project with a case study.
      ...projects.flatMap((project) =>
        project.caseStudy
          ? [
              {
                path: caseStudyPath(project.slug),
                element: (
                  <CaseStudyPage
                    project={project}
                    caseStudy={project.caseStudy}
                  />
                ),
              },
            ]
          : [],
      ),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

const root = document.getElementById("root");
if (!root) throw new Error("The #root element is missing from index.html.");

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
