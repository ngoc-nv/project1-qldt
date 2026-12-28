import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./core/auth/AuthContext";
import { ThemeProvider } from "./core/theme/ThemeContext";
import { AppRoutes } from "./app/routes";
import "./shared/styles/variables.css";
import "./shared/styles/global.css";

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
