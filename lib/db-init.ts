import { runMigrations } from "./db"

// Executar migrations na inicialização
if (typeof window === "undefined") {
  runMigrations()
}
