"use server"

import { db } from "@/lib/db"
import { inboxRule, message, messageLabel } from "@/lib/db/schema"
import { and, desc, eq } from "drizzle-orm"
import { getUserAndTeam } from "@/lib/team"
import { AppError } from "@/lib/app-error"

export type RuleMatchField = "from" | "to" | "subject"
export type RuleActionType = "label" | "star" | "archive" | "trash" | "mark_read"

export interface InboxRuleItem {
  id: number
  name: string
  enabled: boolean
  matchField: RuleMatchField
  matchValue: string
  actionType: RuleActionType
  actionLabelId: number | null
}

export async function listRules(): Promise<InboxRuleItem[]> {
  const { team } = await getUserAndTeam()
  const rows = await db
    .select({
      id: inboxRule.id,
      name: inboxRule.name,
      enabled: inboxRule.enabled,
      matchField: inboxRule.matchField,
      matchValue: inboxRule.matchValue,
      actionType: inboxRule.actionType,
      actionLabelId: inboxRule.actionLabelId,
    })
    .from(inboxRule)
    .where(eq(inboxRule.teamId, team.id))
    .orderBy(desc(inboxRule.createdAt))
  return rows.map((r) => ({
    ...r,
    matchField: r.matchField as RuleMatchField,
    actionType: r.actionType as RuleActionType,
  }))
}

export async function createRule(input: {
  name: string
  matchField: RuleMatchField
  matchValue: string
  actionType: RuleActionType
  actionLabelId?: number | null
}) {
  const { user, team } = await getUserAndTeam()
  const name = input.name.trim().slice(0, 120)
  const matchValue = input.matchValue.trim().slice(0, 500)
  if (!name || !matchValue) throw new AppError("Rule name and match pattern are required", "VALIDATION", 400)
  if (input.actionType === "label" && !input.actionLabelId) {
    throw new AppError("Select a label for this rule", "VALIDATION", 400)
  }
  const [created] = await db
    .insert(inboxRule)
    .values({
      teamId: team.id,
      userId: user.id,
      name,
      enabled: true,
      matchField: input.matchField,
      matchValue,
      actionType: input.actionType,
      actionLabelId: input.actionType === "label" ? input.actionLabelId ?? null : null,
    })
    .returning()
  return created
}

export async function toggleRule(id: number, enabled: boolean) {
  const { team } = await getUserAndTeam()
  await db
    .update(inboxRule)
    .set({ enabled })
    .where(and(eq(inboxRule.teamId, team.id), eq(inboxRule.id, id)))
}

export async function deleteRule(id: number) {
  const { team } = await getUserAndTeam()
  await db.delete(inboxRule).where(and(eq(inboxRule.teamId, team.id), eq(inboxRule.id, id)))
}

export async function applyRulesToSyncedMessage(
  teamId: string,
  messageId: number,
  fields: { fromAddress: string; fromName: string; toAddresses: string; subject: string },
) {
  const rules = await db
    .select()
    .from(inboxRule)
    .where(and(eq(inboxRule.teamId, teamId), eq(inboxRule.enabled, true)))
  if (!rules.length) return

  for (const rule of rules) {
    const needle = rule.matchValue.toLowerCase()
    const haystack =
      rule.matchField === "from"
        ? `${fields.fromName} ${fields.fromAddress}`.toLowerCase()
        : rule.matchField === "to"
          ? fields.toAddresses.toLowerCase()
          : fields.subject.toLowerCase()
    if (!haystack.includes(needle)) continue

    if (rule.actionType === "star") {
      await db.update(message).set({ isStarred: true }).where(and(eq(message.teamId, teamId), eq(message.id, messageId)))
    } else if (rule.actionType === "mark_read") {
      await db.update(message).set({ isRead: true }).where(and(eq(message.teamId, teamId), eq(message.id, messageId)))
    } else if (rule.actionType === "archive") {
      await db.update(message).set({ folderType: "archive" }).where(and(eq(message.teamId, teamId), eq(message.id, messageId)))
    } else if (rule.actionType === "trash") {
      await db.update(message).set({ folderType: "trash" }).where(and(eq(message.teamId, teamId), eq(message.id, messageId)))
    } else if (rule.actionType === "label" && rule.actionLabelId) {
      await db
        .insert(messageLabel)
        .values({ messageId, labelId: rule.actionLabelId })
        .onConflictDoNothing()
    }
  }
}
