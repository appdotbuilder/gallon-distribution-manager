
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type GetEmployeeByIdInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function deleteEmployee(input: GetEmployeeByIdInput): Promise<{ success: boolean }> {
  try {
    // First, delete related gallon pickup records to maintain referential integrity
    await db.delete(gallonPickupsTable)
      .where(eq(gallonPickupsTable.employee_id, input.employee_id))
      .execute();

    // Then delete the employee record
    const result = await db.delete(employeesTable)
      .where(eq(employeesTable.id, input.employee_id))
      .returning()
      .execute();

    // Return success based on whether a record was actually deleted
    return { success: result.length > 0 };
  } catch (error) {
    console.error('Employee deletion failed:', error);
    throw error;
  }
}
