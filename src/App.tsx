import { BrowserRouter } from "react-router";
import { AppRouter } from "./app/router";

function App() {
  return (
    <BrowserRouter>
      <main>
        <h1>Podcast Player</h1>
        <AppRouter />
      </main>
    </BrowserRouter>
  );
}

export default App;
