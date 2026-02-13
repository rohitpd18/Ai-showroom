'use client'

import { useState } from 'react'
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Plus, Trash2, Pencil } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
    useDrivers,
    useCreateDriver,
    useUpdateDriver,
    useUpdateDriverStatus,
    useDeleteDriver
} from "@/hooks/useDrivers"
import { BulkAddDriversDialog } from "./BulkAddDriversDialog"

const driverFormSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    phone: z.string().regex(/^\+[1-9]\d{9,14}$/, 'Must be E.164 format (e.g. +919876543210)'),
})

type DriverFormValues = z.infer<typeof driverFormSchema>

type DriverStatus = 'available' | 'busy' | 'offline'

interface Driver {
    id: string
    name: string
    phone: string
    status: DriverStatus
    created_at: string | null
}


export function DriverManagement() {
    const { toast } = useToast()
    const { data: driversData, isLoading } = useDrivers()
    const createDriver = useCreateDriver()
    const updateDriver = useUpdateDriver()
    const updateDriverStatus = useUpdateDriverStatus()
    const deleteDriver = useDeleteDriver()

    const [isAddOpen, setIsAddOpen] = useState(false)
    const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
    const [isEditOpen, setIsEditOpen] = useState(false)

    const addForm = useForm<DriverFormValues>({
        resolver: zodResolver(driverFormSchema),
        defaultValues: {
            name: '',
            phone: '',
        },
    })

    const editForm = useForm<DriverFormValues>({
        resolver: zodResolver(driverFormSchema),
        defaultValues: {
            name: '',
            phone: '',
        },
    })

    function onAddSubmit(values: DriverFormValues) {
        createDriver.mutate(values, {
            onSuccess: (result) => {
                if ('error' in result && result.error) {
                    toast({ variant: 'destructive', title: 'Error', description: result.error })
                } else {
                    toast({ title: 'Driver added', description: `${values.name} has been added` })
                    setIsAddOpen(false)
                    addForm.reset()
                }
            },
            onError: (error) => {
                toast({ variant: 'destructive', title: 'Error', description: error.message })
            },
        })
    }

    function onEditSubmit(values: DriverFormValues) {
        if (!editingDriver) return

        updateDriver.mutate({ id: editingDriver.id, data: values }, {
            onSuccess: (result) => {
                if ('error' in result && result.error) {
                    toast({ variant: 'destructive', title: 'Error', description: result.error })
                } else {
                    toast({ title: 'Driver updated', description: `${values.name} has been updated` })
                    setIsEditOpen(false)
                    setEditingDriver(null)
                }
            },
            onError: (error) => {
                toast({ variant: 'destructive', title: 'Error', description: error.message })
            },
        })
    }

    function handleStatusChange(id: string, status: DriverStatus) {
        updateDriverStatus.mutate({ id, status }, {
            onSuccess: (result) => {
                if ('error' in result && result.error) {
                    toast({ variant: 'destructive', title: 'Error', description: result.error })
                } else {
                    toast({ title: 'Status updated' })
                }
            },
        })
    }

    function handleDelete(id: string, name: string) {
        deleteDriver.mutate(id, {
            onSuccess: (result) => {
                if ('error' in result && result.error) {
                    toast({ variant: 'destructive', title: 'Error', description: result.error })
                } else {
                    toast({ title: 'Driver deleted', description: `${name} has been removed` })
                }
            },
        })
    }

    function openEditDialog(driver: Driver) {
        setEditingDriver(driver)
        editForm.reset({
            name: driver.name,
            phone: driver.phone,
        })
        setIsEditOpen(true)
    }

    const drivers = driversData?.data ?? []

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Driver Management</h2>
                    <p className="text-muted-foreground">
                        Manage the driver workforce and their availability status.
                    </p>
                </div>
                <div className="flex gap-2">
                    <BulkAddDriversDialog />
                    <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Driver
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add New Driver</DialogTitle>
                            <DialogDescription>
                                Enter the driver details. Phone must be in E.164 format (e.g. +919876543210).
                            </DialogDescription>
                        </DialogHeader>
                        <Form {...addForm}>
                            <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="space-y-4">
                                <FormField
                                    control={addForm.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="John Doe" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={addForm.control}
                                    name="phone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Phone</FormLabel>
                                            <FormControl>
                                                <Input placeholder="+919876543210" {...field} />
                                            </FormControl>
                                            <FormDescription>
                                                E.164 format required (+ followed by country code and number)
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <DialogFooter>
                                    <Button type="submit" disabled={createDriver.isPending}>
                                        {createDriver.isPending ? 'Adding...' : 'Add Driver'}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Driver</DialogTitle>
                        <DialogDescription>
                            Update driver details below.
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...editForm}>
                        <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                            <FormField
                                control={editForm.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Name</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={editForm.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Phone</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <Button type="submit" disabled={updateDriver.isPending}>
                                    {updateDriver.isPending ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Drivers Table */}
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="w-[100px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    Loading drivers...
                                </TableCell>
                            </TableRow>
                        ) : drivers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    No drivers found. Add your first driver above.
                                </TableCell>
                            </TableRow>
                        ) : (
                            drivers.map((driver: Driver) => (
                                <TableRow key={driver.id}>
                                    <TableCell className="font-medium">{driver.name}</TableCell>
                                    <TableCell>{driver.phone}</TableCell>
                                    <TableCell>
                                        <Select
                                            value={driver.status}
                                            onValueChange={(value: DriverStatus) =>
                                                handleStatusChange(driver.id, value)
                                            }
                                        >
                                            <SelectTrigger className="w-[120px] h-8">
                                                <SelectValue asChild>
                                                    <div className="flex items-center">
                                                        {driver.status === 'available' && <Badge variant="default">available</Badge>}
                                                        {driver.status === 'busy' && <Badge variant="secondary">busy</Badge>}
                                                        {driver.status === 'offline' && <Badge variant="outline">offline</Badge>}
                                                    </div>
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="available">
                                                    <Badge variant="default">available</Badge>
                                                </SelectItem>
                                                <SelectItem value="busy">
                                                    <Badge variant="secondary">busy</Badge>
                                                </SelectItem>
                                                <SelectItem value="offline">
                                                    <Badge variant="outline">offline</Badge>
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => openEditDialog(driver)}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Delete Driver?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently remove {driver.name} from the system.
                                                            This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            onClick={() => handleDelete(driver.id, driver.name)}
                                                        >
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
