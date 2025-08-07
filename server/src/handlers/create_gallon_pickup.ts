
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type CreateGallonPickupInput, type GallonPickup } from '../schema';
import { eq, and } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

// Monthly quotas based on employee grade
const MONTHLY_QUOTAS = {
  'G7': 2,
  'G8': 2,
  'G9': 3,
  'G10': 3,
  'G11': 4,
  'G12': 4,
  'G13': 5
} as const;

export const createGallonPickup = async (input: CreateGallonPickupInput): Promise<GallonPickup> => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Check if employee exists and get their grade
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, input.employee_id))
      .execute();

    if (employees.length === 0) {
      throw new Error(`Employee with ID ${input.employee_id} not found`);
    }

    const employee = employees[0];
    const monthlyQuota = MONTHLY_QUOTAS[employee.grade];

    // Get current month usage for this employee
    const currentUsageResult = await db.select({
      total: sql<number>`COALESCE(SUM(${gallonPickupsTable.quantity}), 0)`
    })
      .from(gallonPickupsTable)
      .where(and(
        eq(gallonPickupsTable.employee_id, input.employee_id),
        eq(gallonPickupsTable.month, currentMonth),
        eq(gallonPickupsTable.year, currentYear)
      ))
      .execute();

    const currentUsage = Number(currentUsageResult[0]?.total || 0);
    const remainingQuota = monthlyQuota - currentUsage;

    // Check if employee has sufficient quota
    if (input.quantity > remainingQuota) {
      throw new Error(`Insufficient quota. Requested: ${input.quantity}, Available: ${remainingQuota}`);
    }

    // Create the pickup record
    const result = await db.insert(gallonPickupsTable)
      .values({
        employee_id: input.employee_id,
        quantity: input.quantity,
        pickup_date: currentDate,
        month: currentMonth,
        year: currentYear
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Gallon pickup creation failed:', error);
    throw error;
  }
};
