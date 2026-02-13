'use client'

import { useState } from 'react'
import { createVehicle } from '@/actions/vehicles'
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
import { Plus, Loader2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function AddVehicleDialog() {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        setError('')

        const formData = new FormData(e.currentTarget)
        const data = {
            make: formData.get('make') as string,
            model: formData.get('model') as string,
            year: Number(formData.get('year')),
            license_plate: formData.get('license_plate') as string,
            vin: formData.get('vin') as string,
            status: formData.get('status') as 'active' | 'maintenance' | 'retired',
        }

        const result = await createVehicle(data)

        if (result.error) {
            setError(result.error)
        } else {
            setOpen(false)
            // Reset form? Dialog unmounts anyway usually.
        }
        setLoading(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Vehicle
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New Vehicle</DialogTitle>
                    <DialogDescription>
                        Enter vehicle details. Click save when you&apos;re done.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={onSubmit}>
                    <div className="grid gap-4 py-4">
                        {error && (
                            <div className="p-2 text-sm text-red-500 bg-red-50 rounded">
                                {error}
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="make">Make</Label>
                                <Input id="make" name="make" placeholder="Toyota" required />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="model">Model</Label>
                                <Input id="model" name="model" placeholder="Camry" required />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="year">Year</Label>
                                <Input id="year" name="year" type="number" placeholder="2023" required />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="license_plate">License Plate</Label>
                                <Input id="license_plate" name="license_plate" placeholder="ABC-1234" required />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="vin">VIN (Optional)</Label>
                            <Input id="vin" name="vin" placeholder="1HG..." />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <Select name="status" defaultValue="active">
                                <SelectTrigger>
                                    <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="maintenance">Maintenance</SelectItem>
                                    <SelectItem value="retired">Retired</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save changes
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
