'use client'
import { useState } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Upload, Download, CheckCircle, XCircle } from 'lucide-react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function ImportStudentsPage() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null)
  const [error, setError] = useState('')

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return
    setLoading(true)
    setError('')
    setResult(null)

    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch('/api/students/import', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Import failed')
    } else {
      setResult(data)
    }
    setLoading(false)
  }

  return (
    <div>
      <TopBar title="Import Students" />
      <div className="p-6 max-w-2xl space-y-6">
        <Link href="/dashboard/students" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Bulk Import via CSV</CardTitle>
            <CardDescription>Upload a CSV file to add multiple students at once</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-gray-50 p-4 text-sm">
              <p className="font-medium text-gray-700 mb-2">CSV Format (required columns):</p>
              <code className="text-xs text-gray-600 block">
                admission_number, full_name, date_of_birth, gender, blood_group, address, admission_date
              </code>
              <p className="mt-2 text-xs text-gray-500">Date format: YYYY-MM-DD · Gender: male / female / other</p>
            </div>

            <form onSubmit={handleUpload} className="space-y-4">
              {error && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">
                      {file ? file.name : 'Click to upload or drag and drop'}
                    </p>
                    <p className="text-xs text-gray-400">.CSV files only</p>
                  </div>
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <Button type="submit" disabled={!file || loading} className="w-full">
                <Upload className="h-4 w-4 mr-2" />
                {loading ? 'Importing…' : 'Import Students'}
              </Button>
            </form>

            {result && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-green-700 text-sm">
                  <CheckCircle className="h-4 w-4" />
                  {result.imported} students imported successfully
                </div>
                {result.errors.length > 0 && (
                  <div className="rounded-md bg-red-50 p-3">
                    <p className="text-sm font-medium text-red-700 mb-1">Errors:</p>
                    {result.errors.map((e, i) => (
                      <p key={i} className="text-xs text-red-600 flex items-start gap-1">
                        <XCircle className="h-3 w-3 mt-0.5 shrink-0" />{e}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
