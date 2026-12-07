import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { CategoryPage } from './pages/CategoryPage'
import { ItemPage } from './pages/ItemPage'
import { AdminPage } from './pages/AdminPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="colecoes/:slug" element={<CategoryPage />} />
          <Route path="colecoes/:slug/:itemIndex" element={<ItemPage />} />
        </Route>
        {/* Fora do Layout de propósito: painel de admin não deve ter
            header/footer/banner de cookies/WhatsApp flutuante do site público. */}
        <Route path="admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
