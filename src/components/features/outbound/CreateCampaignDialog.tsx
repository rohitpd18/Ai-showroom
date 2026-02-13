'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { X, Upload, Users } from 'lucide-react'

const createCampaignFormSchema = z.object({
    name: z.string().min(1, 'Campaign name is required'),
    customContext: z.string().optional(),
})

type FormData = z.infer<typeof createCampaignFormSchema>

interface Customer {
    id: string
    name: string
    phone: string
}

interface CreateCampaignDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    customers: Customer[]
    onSubmit: (data: {
        name: string
        customContext?: string
        customerIds?: string[]
        customerPhones?: { phone: string; name?: string }[]
    }) => Promise<void>
}

function isValidE164(phone: string): boolean {
    return /^\+\d{10,15}$/.test(phone)
}

function parseCSV(text: string): { phone: string; name?: string }[] {
    const lines = text.trim().split('\n')
    const results: { phone: string; name?: string }[] = []

    for (const line of lines) {
        const parts = line.split(',').map(p => p.trim())
        if (parts.length >= 1) {
            let phone = parts[0]
            // Try to format as E.164
            if (!phone.startsWith('+')) {
                phone = phone.replace(/\D/g, '')
                if (phone.length === 10) {
                    phone = `+91${phone}`
                } else if (phone.startsWith('91')) {
                    phone = `+${phone}`
                } else {
                    phone = `+${phone}`
                }
            }
            if (isValidE164(phone)) {
                results.push({
                    phone,
                    name: parts[1] || undefined,
                })
            }
        }
    }

    return results
}

export function CreateCampaignDialog({
    open,
    onOpenChange,
    customers,
    onSubmit,
}: CreateCampaignDialogProps) {
    const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([])
    const [csvPhones, setCsvPhones] = useState<{ phone: string; name?: string }[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [activeTab, setActiveTab] = useState('customers')

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<FormData>({
        resolver: zodResolver(createCampaignFormSchema),
    })

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        const reader = new FileReader()
        reader.onload = (e) => {
            const text = e.target?.result as string
            const phones = parseCSV(text)
            setCsvPhones(phones)
        }
        reader.readAsText(file)
    }

    const toggleCustomer = (id: string) => {
        setSelectedCustomerIds(prev =>
            prev.includes(id)
                ? prev.filter(cid => cid !== id)
                : [...prev, id]
        )
    }

    const removeCSVPhone = (phone: string) => {
        setCsvPhones(prev => prev.filter(p => p.phone !== phone))
    }

    const onFormSubmit = async (data: FormData) => {
        setIsSubmitting(true)
        try {
            await onSubmit({
                name: data.name,
                customContext: data.customContext,
                customerIds: selectedCustomerIds.length > 0 ? selectedCustomerIds : undefined,
                customerPhones: csvPhones.length > 0 ? csvPhones : undefined,
            })
            reset()
            setSelectedCustomerIds([])
            setCsvPhones([])
            onOpenChange(false)
        } finally {
            setIsSubmitting(false)
        }
    }

    const totalSelected = selectedCustomerIds.length + csvPhones.length

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Create New Campaign</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Campaign Name</Label>
                        <Input
                            id="name"
                            placeholder="e.g., December Service Reminder"
                            {...register('name')}
                        />
                        {errors.name && (
                            <p className="text-sm text-destructive">{errors.name.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="customContext">Custom Context (Optional)</Label>
                        <Textarea
                            id="customContext"
                            placeholder="e.g., Mention 20% holiday discount for bookings this week..."
                            rows={3}
                            {...register('customContext')}
                        />
                        <p className="text-xs text-muted-foreground">
                            This will be added to the AI&apos;s instructions for all calls
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label>Select Customers ({totalSelected} selected)</Label>
                        <Tabs value={activeTab} onValueChange={setActiveTab}>
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="customers">
                                    <Users className="h-4 w-4 mr-2" />
                                    Existing Customers
                                </TabsTrigger>
                                <TabsTrigger value="csv">
                                    <Upload className="h-4 w-4 mr-2" />
                                    CSV Upload
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="customers" className="mt-2">
                                <ScrollArea className="h-48 border rounded-md p-2">
                                    {customers.length === 0 ? (
                                        <p className="text-sm text-muted-foreground text-center py-4">
                                            No customers found
                                        </p>
                                    ) : (
                                        <div className="space-y-1">
                                            {customers.map(customer => (
                                                <div
                                                    key={customer.id}
                                                    className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                                                        selectedCustomerIds.includes(customer.id)
                                                            ? 'bg-primary/10'
                                                            : 'hover:bg-muted'
                                                    }`}
                                                    onClick={() => toggleCustomer(customer.id)}
                                                >
                                                    <div>
                                                        <p className="font-medium">{customer.name}</p>
                                                        <p className="text-sm text-muted-foreground">
                                                            {customer.phone}
                                                        </p>
                                                    </div>
                                                    {selectedCustomerIds.includes(customer.id) && (
                                                        <Badge variant="secondary">Selected</Badge>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </ScrollArea>
                            </TabsContent>

                            <TabsContent value="csv" className="mt-2 space-y-2">
                                <Input
                                    type="file"
                                    accept=".csv,.txt"
                                    onChange={handleFileUpload}
                                />
                                <p className="text-xs text-muted-foreground">
                                    CSV format: phone,name (one per line). E.164 format recommended.
                                </p>
                                {csvPhones.length > 0 && (
                                    <ScrollArea className="h-32 border rounded-md p-2">
                                        <div className="flex flex-wrap gap-1">
                                            {csvPhones.map(({ phone, name }) => (
                                                <Badge
                                                    key={phone}
                                                    variant="secondary"
                                                    className="cursor-pointer"
                                                    onClick={() => removeCSVPhone(phone)}
                                                >
                                                    {name || phone}
                                                    <X className="h-3 w-3 ml-1" />
                                                </Badge>
                                            ))}
                                        </div>
                                    </ScrollArea>
                                )}
                            </TabsContent>
                        </Tabs>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting || totalSelected === 0}
                        >
                            {isSubmitting ? 'Creating...' : `Create Campaign (${totalSelected} calls)`}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
