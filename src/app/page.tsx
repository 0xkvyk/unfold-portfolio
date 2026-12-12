import PaperScene from '@/components/world/PaperScene'
import FpsMeter from '@/components/FpsMeter'

export default function Home() {
  return (
    <main className="h-screen w-screen">
      <PaperScene />
      <FpsMeter />
    </main>
  )
}
