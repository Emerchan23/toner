import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Listar todas as substituições
export async function GET() {
  try {
    const db = getDb()

    const replacements = (db as any)
      .prepare(
        `
      SELECT 
        r.*,
        old_p.brand as old_printer_brand,
        old_p.model as old_printer_model,
        old_p.serial_number as old_printer_serial,
        new_p.brand as new_printer_brand,
        new_p.model as new_printer_model,
        new_p.serial_number as new_printer_serial
      FROM replacements r
      LEFT JOIN printers old_p ON r.old_printer_id = old_p.id
      LEFT JOIN printers new_p ON r.new_printer_id = new_p.id
      ORDER BY r.replacement_date DESC
    `,
      )
      .all()

    return NextResponse.json(replacements)
  } catch (error) {
    console.error("[v0] Error fetching replacements:", error)
    return NextResponse.json({ error: "Erro ao buscar substituições" }, { status: 500 })
  }
}
