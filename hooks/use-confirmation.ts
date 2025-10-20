"use client"

import { useState, useCallback } from "react"

interface ConfirmationOptions {
  title?: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: "destructive" | "default"
}

interface ConfirmationState extends ConfirmationOptions {
  open: boolean
  onConfirm?: () => void
}

export function useConfirmation() {
  const [state, setState] = useState<ConfirmationState>({
    open: false,
    title: "Confirmar Exclusão",
    description: "Esta ação não pode ser desfeita. Tem certeza que deseja continuar?",
    confirmText: "Excluir",
    cancelText: "Cancelar",
    variant: "destructive"
  })

  const confirm = useCallback((
    onConfirm: () => void,
    options?: ConfirmationOptions
  ) => {
    setState({
      open: true,
      onConfirm,
      title: options?.title || "Confirmar Exclusão",
      description: options?.description || "Esta ação não pode ser desfeita. Tem certeza que deseja continuar?",
      confirmText: options?.confirmText || "Excluir",
      cancelText: options?.cancelText || "Cancelar",
      variant: options?.variant || "destructive"
    })
  }, [])

  const handleConfirm = useCallback(() => {
    if (state.onConfirm) {
      state.onConfirm()
    }
    setState(prev => ({ ...prev, open: false }))
  }, [state.onConfirm])

  const handleCancel = useCallback(() => {
    setState(prev => ({ ...prev, open: false }))
  }, [])

  return {
    ...state,
    confirm,
    onConfirm: handleConfirm,
    onOpenChange: handleCancel
  }
}