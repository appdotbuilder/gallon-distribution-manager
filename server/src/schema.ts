
import { z } from 'zod';

// Employee Grade enum
export const employeeGradeSchema = z.enum(['G7', 'G8', 'G9', 'G10', 'G11', 'G12', 'G13']);
export type EmployeeGrade = z.infer<typeof employeeGradeSchema>;

// Employee schema
export const employeeSchema = z.object({
  id: z.string(), // Employee ID (barcode scannable)
  name: z.string(),
  department: z.string(),
  grade: employeeGradeSchema,
  location: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Employee = z.infer<typeof employeeSchema>;

// Gallon pickup schema
export const gallonPickupSchema = z.object({
  id: z.number(),
  employee_id: z.string(),
  quantity: z.number().int().positive(),
  pickup_date: z.coerce.date(),
  month: z.number().int().min(1).max(12), // Month for quota tracking
  year: z.number().int(),
  created_at: z.coerce.date()
});

export type GallonPickup = z.infer<typeof gallonPickupSchema>;

// Admin user schema
export const adminUserSchema = z.object({
  id: z.number(),
  username: z.string(),
  password_hash: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AdminUser = z.infer<typeof adminUserSchema>;

// Input schemas for creating/updating employees
export const createEmployeeInputSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  department: z.string().min(1),
  grade: employeeGradeSchema,
  location: z.string().min(1)
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeInputSchema>;

export const updateEmployeeInputSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  department: z.string().min(1).optional(),
  grade: employeeGradeSchema.optional(),
  location: z.string().min(1).optional()
});

export type UpdateEmployeeInput = z.infer<typeof updateEmployeeInputSchema>;

// Input schema for gallon pickup
export const createGallonPickupInputSchema = z.object({
  employee_id: z.string(),
  quantity: z.number().int().positive()
});

export type CreateGallonPickupInput = z.infer<typeof createGallonPickupInputSchema>;

// Input schema for admin login
export const adminLoginInputSchema = z.object({
  username: z.string(),
  password: z.string()
});

export type AdminLoginInput = z.infer<typeof adminLoginInputSchema>;

// Employee with quota info schema
export const employeeWithQuotaSchema = z.object({
  id: z.string(),
  name: z.string(),
  department: z.string(),
  grade: employeeGradeSchema,
  location: z.string(),
  monthly_quota: z.number().int(),
  current_month_used: z.number().int(),
  remaining_quota: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type EmployeeWithQuota = z.infer<typeof employeeWithQuotaSchema>;

// Pickup history with employee info schema
export const pickupHistorySchema = z.object({
  id: z.number(),
  employee_id: z.string(),
  employee_name: z.string(),
  department: z.string(),
  grade: employeeGradeSchema,
  location: z.string(),
  quantity: z.number().int(),
  pickup_date: z.coerce.date(),
  month: z.number().int(),
  year: z.number().int()
});

export type PickupHistory = z.infer<typeof pickupHistorySchema>;

// Query input schemas
export const getEmployeeByIdInputSchema = z.object({
  employee_id: z.string()
});

export type GetEmployeeByIdInput = z.infer<typeof getEmployeeByIdInputSchema>;

export const getPickupHistoryInputSchema = z.object({
  start_date: z.coerce.date().optional(),
  end_date: z.coerce.date().optional(),
  employee_id: z.string().optional()
});

export type GetPickupHistoryInput = z.infer<typeof getPickupHistoryInputSchema>;
