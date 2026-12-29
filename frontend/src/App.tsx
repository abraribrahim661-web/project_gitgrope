import { AppRouter } from './app/router/app-router';
import { AuthProvider } from './features/authentication/context/auth-provider';

export function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}

export default App;
