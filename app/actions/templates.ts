"use server"

import { db } from "@/lib/db"
import { mailTemplate } from "@/lib/db/schema"
import { and, desc, eq } from "drizzle-orm"
import { getUserAndTeam } from "@/lib/team"
import { AppError } from "@/lib/app-error"
import { sanitizeEmailHtml } from "@/lib/mail/message-content"

export interface MailTemplateItem {
  id: number
  name: string
  subject: string
  bodyHtml: string
}

export async function listTemplates(): Promise<MailTemplateItem[]> {
  const { team } = await getUserAndTeam()
  const rows = await db
    .select({
      id: mailTemplate.id,
      name: mailTemplate.name,
      subject: mailTemplate.subject,
      bodyHtml: mailTemplate.bodyHtml,
    })
    .from(mailTemplate)
    .where(eq(mailTemplate.teamId, team.id))
    .orderBy(desc(mailTemplate.updatedAt))
  return rows
}

export async function createTemplate(input: { name: string; subject: string; bodyHtml: string }) {
  const { user, team } = await getUserAndTeam()
  const name = input.name.trim().slice(0, 120)
  if (!name) throw new AppError("Template name is required", "VALIDATION", 400)
  const subject = input.subject.trim().slice(0, 500)
  const bodyHtml = sanitizeEmailHtml(input.bodyHtml.slice(0, 200_000))
  const [created] = await db
    .insert(mailTemplate)
    .values({
      teamId: team.id,
      userId: user.id,
      name,
      subject,
      bodyHtml,
    })
    .returning({ id: mailTemplate.id, name: mailTemplate.name, subject: mailTemplate.subject, bodyHtml: mailTemplate.bodyHtml })
  return created
}

export async function deleteTemplate(id: number) {
  const { team } = await getUserAndTeam()
  await db.delete(mailTemplate).where(and(eq(mailTemplate.teamId, team.id), eq(mailTemplate.id, id)))
}
