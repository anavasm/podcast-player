import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { BrowserRouter } from "react-router";
import { AppRouter } from "./app/router";
import { NavigationProvider } from "./contexts/navigation";
import { queryClient, DAY_MS } from "./app/queryClient";
import { queryPersister, QUERY_CACHE_VERSION } from "./app/queryPersister";

function App() {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: DAY_MS,
        buster: QUERY_CACHE_VERSION,
      }}
    >
      <BrowserRouter>
        <NavigationProvider>
          <AppRouter />
        </NavigationProvider>
      </BrowserRouter>
    </PersistQueryClientProvider>
  );
}

export default App;
