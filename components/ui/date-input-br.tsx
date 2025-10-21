"use client"

import React, { useState, useEffect, useRef } from "react"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface DateInputBRProps {
  value: string // formato YYYY-MM-DD
  onChange: (value: string) => void // retorna formato YYYY-MM-DD
  className?: string
  id?: string
  required?: boolean
}

export function DateInputBR({ value, onChange, className, id, required }: DateInputBRProps) {
  // Converter YYYY-MM-DD para DD/MM/YYYY para exibição
  const formatToDisplay = (dateValue: string) => {
    if (!dateValue) return ""
    const [year, month, day] = dateValue.split("-")
    return `${day}/${month}/${year}`
  }

  // Converter DD/MM/YYYY para YYYY-MM-DD
  const formatToValue = (displayValue: string) => {
    if (!displayValue) return ""
    const cleanValue = displayValue.replace(/\D/g, "")
    
    if (cleanValue.length === 8) {
      const day = cleanValue.substring(0, 2)
      const month = cleanValue.substring(2, 4)
      const year = cleanValue.substring(4, 8)
      
      // Validar data
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
      if (date.getFullYear() == parseInt(year) && 
          date.getMonth() == parseInt(month) - 1 && 
          date.getDate() == parseInt(day)) {
        return `${year}-${month}-${day}`
      }
    }
    return ""
  }

  // Converter YYYY-MM-DD para Date object
  const parseDate = (dateValue: string): Date | undefined => {
    if (!dateValue) return undefined
    const [year, month, day] = dateValue.split("-")
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  }

  const [displayValue, setDisplayValue] = useState(formatToDisplay(value))
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setDisplayValue(formatToDisplay(value))
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let inputValue = e.target.value.replace(/\D/g, "")
    
    // Limitar a 8 dígitos
    if (inputValue.length > 8) {
      inputValue = inputValue.substring(0, 8)
    }
    
    // Aplicar máscara DD/MM/YYYY
    let formattedValue = ""
    if (inputValue.length > 0) {
      formattedValue = inputValue.substring(0, 2)
    }
    if (inputValue.length > 2) {
      formattedValue += "/" + inputValue.substring(2, 4)
    }
    if (inputValue.length > 4) {
      formattedValue += "/" + inputValue.substring(4, 8)
    }
    
    setDisplayValue(formattedValue)
    
    // Se a data estiver completa, converter e enviar
    if (inputValue.length === 8) {
      const convertedValue = formatToValue(formattedValue)
      if (convertedValue) {
        onChange(convertedValue)
      }
    } else if (inputValue.length === 0) {
      onChange("")
    }
  }

  const handleBlur = () => {
    // Tentar converter a data atual ao perder o foco
    const convertedValue = formatToValue(displayValue)
    if (convertedValue) {
      onChange(convertedValue)
    } else if (displayValue && displayValue.length > 0) {
      // Se a data não é válida, restaurar o valor anterior
      setDisplayValue(formatToDisplay(value))
    }
  }

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const newValue = `${year}-${month}-${day}`
      
      onChange(newValue)
      setDisplayValue(formatToDisplay(newValue))
      setIsOpen(false)
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        type="text"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="DD/MM/AAAA"
        className={cn("pr-10", className)}
        required={required}
        maxLength={10}
      />
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
            onClick={() => setIsOpen(!isOpen)}
            type="button"
          >
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={parseDate(value)}
            onSelect={handleDateSelect}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}