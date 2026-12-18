export default function SetupPage() {
  return (
    <main>
      <svg className="notebook" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="6" y="4" width="21" height="24" rx="4" />
        <path d="M4 10h5m-5 6h5m-5 6h5m5-6 3 3 5-6" />
      </svg>
      <h1>Agenda Eduardo</h1>
      <p className="subtitle">Organizador personal</p>
      <p className="message">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="8" />
          <path d="m6.5 10 2.4 2.4 4.6-4.8" />
        </svg>
        Base tecnológica inicializada correctamente.
      </p>
      <footer>
        <span>V0.0</span> En desarrollo
      </footer>
    </main>
  )
}
