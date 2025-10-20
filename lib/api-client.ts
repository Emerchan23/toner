export async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include'
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Erro na requisição" }))
    throw new Error(error.error || "Erro na requisição")
  }
  return response.json()
}

export async function poster<T>(url: string, data: any): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: 'include'
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Erro na requisição" }))
    throw new Error(error.error || "Erro na requisição")
  }
  return response.json()
}

export async function putter<T>(url: string, data: any): Promise<T> {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: 'include'
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Erro na requisição" }))
    throw new Error(error.error || "Erro na requisição")
  }
  return response.json()
}

export async function deleter(url: string): Promise<void> {
  const response = await fetch(url, { 
    method: "DELETE",
    credentials: 'include'
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Erro na requisição" }))
    throw new Error(error.error || "Erro na requisição")
  }
}
