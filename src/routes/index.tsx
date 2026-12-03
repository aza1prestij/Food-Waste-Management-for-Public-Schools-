import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 px-6">
      <p className="text-sm font-medium tracking-wide text-emerald-700 uppercase">Sisa Kantin</p>
      <h1 className="text-3xl font-semibold">Canteen food waste, measured daily.</h1>
      <p className="text-stone-600">
        The app is being built. Sign-in and daily logging arrive in the next milestones.
      </p>
    </main>
  )
}
