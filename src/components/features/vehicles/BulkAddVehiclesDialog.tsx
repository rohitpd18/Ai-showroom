'use client'

import { useState } from 'react'
import { bulkCreateVehicles } from '@/actions/vehicles'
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

export function BulkAddVehiclesDialog() {
    const [open, setOpen] = useState(false)
    const [parsedVehicles, setParsedVehicles] = useState<{ make: string; model: string; year: number; license_plate: string }[]>([])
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
                    // CSV parse: Make, Model, Year, License Plate
                    const parts = line.split(/[,;]/).map(p => p.trim())
                    
                    // Skip header if detected (basic check)
                    if (parts[0]?.toLowerCase() === 'make' && parts[1]?.toLowerCase() === 'model') return null

                    if (parts.length >= 4) {
                        const year = parseInt(parts[2])
                        if (!isNaN(year)) {
                            return { make: parts[0], model: parts[1], year, license_plate: parts[3] }
                        }
                    }
                    return null
                })
                .filter(Boolean) as { make: string; model: string; year: number; license_plate: string }[]

            if (parsed.length > 0) {
                setParsedVehicles(parsed)
                setStep('preview')
            } else {
                setResult({ errors: ['No valid data found in file.'] })
                setStep('result')
            }
        }
        reader.readAsText(csvFile)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const res = await bulkCreateVehicles(parsedVehicles)
            if (res.error && !res.count) {
                // Fatal error
                setResult({ errors: [res.error, ...(res.errors || [])] })
            } else {
                // Success (partial or full)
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
        setParsedVehicles([])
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
            <DialogContent className="sm:max-w-[700px]">
                <DialogHeader>
                    <DialogTitle>Bulk Add Vehicles</DialogTitle>
                    <DialogDescription>
                        Import multiple vehicles via CSV file. (Format: Make, Model, Year, License Plate)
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
                                Format: Make, Model, Year, License Plate per line.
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
                            Preview ({parsedVehicles.length} vehicles)
                        </div>
                        <ScrollArea className="h-[200px] border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Make</TableHead>
                                        <TableHead>Model</TableHead>
                                        <TableHead>Year</TableHead>
                                        <TableHead>License Plate</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {parsedVehicles.map((v, i) => (
                                        <TableRow key={i}>
                                            <TableCell>{v.make}</TableCell>
                                            <TableCell>{v.model}</TableCell>
                                            <TableCell>{v.year}</TableCell>
                                            <TableCell>{v.license_plate}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Confirm Import</AlertTitle>
                            <AlertDescription>
                                This will add {parsedVehicles.length} vehicles.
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
                                Import Vehicles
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
