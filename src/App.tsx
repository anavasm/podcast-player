import { BrowserRouter } from "react-router";
import { AppRouter } from "./app/router";

function App() {
  return (
    <BrowserRouter>
      <main>
        <AppRouter />
      </main>
    </BrowserRouter>
  );
}

export default App;
