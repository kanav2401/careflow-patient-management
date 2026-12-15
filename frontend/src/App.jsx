import { Toaster } from 'react-hot-toast'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            fontFamily: 'Inter, system-ui, sans-serif',
            borderRadius: '10px',
          },
          success: {
            style: { borderLeft: '4px solid #16A34A' },
          },
          error: {
            style: { borderLeft: '4px solid #DC2626' },
          },
        }}
      />
      <Dashboard />
    </>
  )
}
