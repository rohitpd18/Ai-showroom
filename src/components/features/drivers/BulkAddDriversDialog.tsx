'use client'

import { useState } from 'react'
import { bulkCreateDrivers } from '@/actions/drivers'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, CheckCircle2, Loader2, FileSpreadsheet } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export function BulkAddDriversDialog() {
    const [open, setOpen] = useState(false)
    const [parsedDrivers, setParsedDrivers] = useState<{ name: string; phone: string }[]>([])
    const [step, setStep] = useState<'input' | 'preview' | 'result'>('input')
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState<{ count?: number; skipped?: number; errors?: string[] } | null>(null)

    // New state for file input
    const [csvFile, setCsvFile] = useState<File | null>(null)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setCsvFile(e.target.files[0])
        }
    }

    const handleParse = () => {
        if (!csvFile) return

        const reader = new FileReader()
        reader.onload = (e) => {
            const content = e.target?.result as string
            if (!content) return

            const lines = content.split(/\r\n|\n/)
            const parsed = lines
                .map(line => {
                    const parts = line.split(/[,;]/).map(p => p.trim())
                    // Should we handle header row? 
                    // Let's assume if line contains "name" or "phone" it's header and skip
                    if (parts[0]?.toLowerCase() === 'name' && parts[1]?.toLowerCase().includes('phone')) return null

                    if (parts.length >= 2) {
                        return { name: parts[0], phone: parts[1] }
                    }
                    return null
                })
                .filter(Boolean) as { name: string; phone: string }[]

            if (parsed.length > 0) {
                setParsedDrivers(parsed)
                setStep('preview')
            } else {
                // Show error or something?
                setResult({ errors: ['No valid data found in file.'] })
                setStep('result')
            }
        }
        reader.readAsText(csvFile)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const res = await bulkCreateDrivers(parsedDrivers)
            if (res.error && !res.count) {
                // Fatal error
                setResult({ errors: [res.error, ...(res.errors || [])] })
            } else {
                setResult({
                    count: res.count,
                    skipped: res.skipped,
                    errors: res.errors
                })
            }
            setStep('result')
        } catch {
            setResult({ errors: ['An unexpected error occurred'] })
            setStep('result')
        } finally {
            setLoading(false)
        }
    }

    const reset = () => {
        setStep('input')
        setParsedDrivers([])
        setResult(null)
        setCsvFile(null)
    }

    const handleOpenChange = (newOpen: boolean) => {
        setOpen(newOpen)
        if (!newOpen) {
            setTimeout(reset, 300)
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Bulk Import
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Bulk Add Drivers</DialogTitle>
                    <DialogDescription>
                        Import multiple drivers via CSV file. (Format: Name, Phone)
                    </DialogDescription>
                </DialogHeader>

                {step === 'input' && (
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="csv-file">
                                Upload CSV File
                            </Label>
                            <Input
                                id="csv-file"
                                type="file"
                                accept=".csv"
                                onChange={handleFileChange}
                            />
                            <p className="text-xs text-muted-foreground">
                                File should contain rows of: <code>Name, Phone</code>
                            </p>
                            {csvFile && (
                                <p className="text-sm font-medium text-blue-600">
                                    Selected: {csvFile.name}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {step === 'preview' && (
                    <div className="py-4 space-y-4">
                        <div className="text-sm font-medium">
                            Preview ({parsedDrivers.length} drivers)
                        </div>
                        <ScrollArea className="h-[200px] border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Phone</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {parsedDrivers.map((d, i) => (
                                        <TableRow key={i}>
                                            <TableCell>{d.name}</TableCell>
                                            <TableCell>{d.phone}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Confirm Import</AlertTitle>
                            <AlertDescription>
                                This will add {parsedDrivers.length} drivers to the database.
                            </AlertDescription>
                        </Alert>
                    </div>
                )}

                {step === 'result' && result && (
                    <div className="py-4 space-y-4">
                        <div className="flex items-center gap-2 text-lg font-medium text-emerald-600">
                            <CheckCircle2 className="h-6 w-6" />
                            Import Completed
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-center">
                            <div className="p-3 bg-slate-50 rounded-lg">
                                <div className="text-2xl font-bold">{result.count || 0}</div>
                                <div className="text-xs text-muted-foreground uppercase tracking-wide">Added</div>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-lg">
                                <div className="text-2xl font-bold text-amber-600">{result.skipped || 0}</div>
                                <div className="text-xs text-muted-foreground uppercase tracking-wide">Skipped</div>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-lg">
                                <div className="text-2xl font-bold text-rose-600">{result.errors?.length || 0}</div>
                                <div className="text-xs text-muted-foreground uppercase tracking-wide">Errors</div>
                            </div>
                        </div>
                        
                        {result.errors && result.errors.length > 0 && (
                            <ScrollArea className="h-[100px] w-full rounded-md border p-2 bg-rose-50 text-rose-800 text-sm">
                                <ul className="list-disc pl-4 space-y-1">
                                    {result.errors.map((e, i) => (
                                        <li key={i}>{e}</li>
                                    ))}
                                </ul>
                            </ScrollArea>
                        )}
                    </div>
                )}

                <DialogFooter>
                    {step === 'input' && (
                        <Button onClick={handleParse} disabled={!csvFile}>
                            Next: Preview
                        </Button>
                    )}
                    {step === 'preview' && (
                        <div className="flex w-full justify-between">
                            <Button variant="ghost" onClick={() => setStep('input')}>
                                Back
                            </Button>
                            <Button onClick={handleSubmit} disabled={loading}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Import Drivers
                            </Button>
                        </div>
                    )}
                    {step === 'result' && (
                        <Button onClick={() => setOpen(false)}>
                            Close
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
