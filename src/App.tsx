import { BrowserRouter } from "react-router";
import { AppRouter } from "./app/router";
import { NavigationProvider } from "./contexts/navigation";

function App() {
  return (
    <BrowserRouter>
      <NavigationProvider>
        <AppRouter />
      </NavigationProvider>
    </BrowserRouter>
  );
}

export default App;
