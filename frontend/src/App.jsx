import { Route, Routes } from "react-router"
import Login from "./pages/login"
import Dashboard from "./pages/dashboard"

const App = () => {
  return (
    <div>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>

    </div>
  )
}

export default App