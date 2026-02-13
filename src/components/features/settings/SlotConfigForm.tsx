'use client'

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { format } from "date-fns"
import { CalendarIcon, Trash2, Pencil } from "lucide-react"
import { useState } from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { useSlots, useUpsertSlot, useBulkUpsertSlots, useDeleteSlot } from "@/hooks/useSlots"

const singleFormSchema = z.object({
  date: z.date(),
  capacity: z.number().int().min(1, {
    message: "Capacity must be at least 1.",
  }),
})

const bulkFormSchema = z.object({
  capacity: z.number().int().min(1, {
    message: "Capacity must be at least 1.",
  }),
})

export function SlotConfigForm() {
  const { toast } = useToast()
  const upsertSlot = useUpsertSlot()
  const bulkUpsertSlots = useBulkUpsertSlots()
  const deleteSlot = useDeleteSlot()
  
  // Mode toggle: single vs bulk
  const [mode, setMode] = useState<'single' | 'bulk'>('single')
  
  // Bulk date range state
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  
  // Fetch slots for next 30 days for display list
  const today = new Date()
  const nextMonth = new Date()
  nextMonth.setDate(today.getDate() + 30)
  
  const { data: slotsData, isLoading } = useSlots(
    today.toISOString().split('T')[0],
    nextMonth.toISOString().split('T')[0]
  )

  const singleForm = useForm<z.infer<typeof singleFormSchema>>({
    resolver: zodResolver(singleFormSchema),
    defaultValues: {
      capacity: 20,
    },
  })

  const bulkForm = useForm<z.infer<typeof bulkFormSchema>>({
    resolver: zodResolver(bulkFormSchema),
    defaultValues: {
      capacity: 20,
    },
  })

  function onSingleSubmit(values: z.infer<typeof singleFormSchema>) {
    const formattedDate = values.date.toISOString().split('T')[0]
    
    upsertSlot.mutate({ date: formattedDate, capacity: values.capacity }, {
      onSuccess: () => {
        toast({
          title: "Capacity Updated",
          description: `Set capacity to ${values.capacity} for ${formattedDate}`,
        })
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message,
        })
      }
    })
  }

  function onBulkSubmit(values: z.infer<typeof bulkFormSchema>) {
    if (!dateRange?.from || !dateRange?.to) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select a date range",
      })
      return
    }
    
    const startDate = dateRange.from.toISOString().split('T')[0]
    const endDate = dateRange.to.toISOString().split('T')[0]
    
    bulkUpsertSlots.mutate({ startDate, endDate, capacity: values.capacity }, {
      onSuccess: (data) => {
        if ('count' in data && data.count) {
          toast({
            title: "Bulk Capacity Updated",
            description: `Set capacity to ${values.capacity} for ${data.count} days`,
          })
          setDateRange(undefined)
        }
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message,
        })
      }
    })
  }

  function handleDelete(id: string) {
    deleteSlot.mutate(id, {
      onSuccess: () => {
        toast({ title: "Slot deleted" })
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message,
        })
      }
    })
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          {/* Mode Toggle */}
          <div className="flex gap-2">
            <Button 
              variant={mode === 'single' ? 'default' : 'outline'} 
              onClick={() => setMode('single')}
              type="button"
            >
              Single Date
            </Button>
            <Button 
              variant={mode === 'bulk' ? 'default' : 'outline'} 
              onClick={() => setMode('bulk')}
              type="button"
            >
              Date Range
            </Button>
          </div>

          {mode === 'single' ? (
            <>
              <h3 className="text-lg font-medium">Set Daily Capacity</h3>
              <Form {...singleForm}>
                <form onSubmit={singleForm.handleSubmit(onSingleSubmit)} className="space-y-4">
                  <FormField
                    control={singleForm.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-[240px] pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date < new Date(new Date().setHours(0, 0, 0, 0))
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormDescription>
                          Select the date to configure.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={singleForm.control}
                    name="capacity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Capacity</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => {
                              const val = e.target.valueAsNumber
                              field.onChange(isNaN(val) ? 1 : val)
                            }} 
                          />
                        </FormControl>
                        <FormDescription>
                          Total slots available for this day.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={upsertSlot.isPending}>
                    {upsertSlot.isPending ? "Saving..." : "Save Configuration"}
                  </Button>
                </form>
              </Form>
            </>
          ) : (
            <>
              <h3 className="text-lg font-medium">Set Bulk Capacity</h3>
              <Form {...bulkForm}>
                <form onSubmit={bulkForm.handleSubmit(onBulkSubmit)} className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                      Date Range
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-[300px] justify-start text-left font-normal",
                            !dateRange && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dateRange?.from ? (
                            dateRange.to ? (
                              <>
                                {format(dateRange.from, "LLL dd, y")} -{" "}
                                {format(dateRange.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(dateRange.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={dateRange?.from}
                          selected={dateRange}
                          onSelect={setDateRange}
                          numberOfMonths={2}
                          disabled={(date) =>
                            date < new Date(new Date().setHours(0, 0, 0, 0))
                          }
                        />
                      </PopoverContent>
                    </Popover>
                    <p className="text-[0.8rem] text-muted-foreground">
                      Select start and end dates for bulk configuration.
                    </p>
                  </div>
                  <FormField
                    control={bulkForm.control}
                    name="capacity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Capacity</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => {
                              const val = e.target.valueAsNumber
                              field.onChange(isNaN(val) ? 1 : val)
                            }} 
                          />
                        </FormControl>
                        <FormDescription>
                          Total slots available for each day in the range.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={bulkUpsertSlots.isPending}>
                    {bulkUpsertSlots.isPending ? "Saving..." : "Apply to Range"}
                  </Button>
                </form>
              </Form>
            </>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Upcoming Configurations</h3>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Booked</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">Loading...</TableCell>
                  </TableRow>
                ) : slotsData?.data?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">No slots configured.</TableCell>
                  </TableRow>
                ) : (
                  slotsData?.data?.map((slot) => (
                    <TableRow key={slot.id}>
                      <TableCell>{format(new Date(slot.slot_time), "PPP")}</TableCell>
                      <TableCell>{slot.capacity}</TableCell>
                      <TableCell>{slot.booked_count}</TableCell>
                      <TableCell>
                        <AlertDialog>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="mr-2"
                            onClick={() => {
                              setMode('single')
                              singleForm.setValue('date', new Date(slot.slot_time))
                              singleForm.setValue('capacity', slot.capacity)
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={deleteSlot.isPending}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete this slot?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove the capacity configuration for {format(new Date(slot.slot_time), "PPP")}. 
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(slot.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  )
}
