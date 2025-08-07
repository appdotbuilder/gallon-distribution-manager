
import { serial, text, pgTable, timestamp, integer, pgEnum, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Employee grade enum
export const employeeGradeEnum = pgEnum('employee_grade', ['G7', 'G8', 'G9', 'G10', 'G11', 'G12', 'G13']);

// Employees table
export const employeesTable = pgTable('employees', {
  id: varchar('id', { length: 50 }).primaryKey(), // Employee ID (barcode scannable)
  name: text('name').notNull(),
  department: text('department').notNull(),
  grade: employeeGradeEnum('grade').notNull(),
  location: text('location').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Gallon pickups table
export const gallonPickupsTable = pgTable('gallon_pickups', {
  id: serial('id').primaryKey(),
  employee_id: varchar('employee_id', { length: 50 }).notNull().references(() => employeesTable.id),
  quantity: integer('quantity').notNull(),
  pickup_date: timestamp('pickup_date').defaultNow().notNull(),
  month: integer('month').notNull(), // Month for quota tracking (1-12)
  year: integer('year').notNull(), // Year for quota tracking
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Admin users table
export const adminUsersTable = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  username: text('username').unique().notNull(),
  password_hash: text('password_hash').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const employeesRelations = relations(employeesTable, ({ many }) => ({
  pickups: many(gallonPickupsTable)
}));

export const gallonPickupsRelations = relations(gallonPickupsTable, ({ one }) => ({
  employee: one(employeesTable, {
    fields: [gallonPickupsTable.employee_id],
    references: [employeesTable.id]
  })
}));

// TypeScript types for the table schemas
export type Employee = typeof employeesTable.$inferSelect;
export type NewEmployee = typeof employeesTable.$inferInsert;
export type GallonPickup = typeof gallonPickupsTable.$inferSelect;
export type NewGallonPickup = typeof gallonPickupsTable.$inferInsert;
export type AdminUser = typeof adminUsersTable.$inferSelect;
export type NewAdminUser = typeof adminUsersTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  employees: employeesTable,
  gallonPickups: gallonPickupsTable,
  adminUsers: adminUsersTable
};
