import { ParentNav } from '@/components/layout/ParentNav'

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <ParentNav />
      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  )
}
