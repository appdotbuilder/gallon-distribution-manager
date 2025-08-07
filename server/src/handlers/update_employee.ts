
import { db } from '../db';
import { employeesTable } from '../db/schema';
import { type UpdateEmployeeInput, type Employee } from '../schema';
import { eq } from 'drizzle-orm';

export const updateEmployee = async (input: UpdateEmployeeInput): Promise<Employee> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {};
    
    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    
    if (input.department !== undefined) {
      updateData.department = input.department;
    }
    
    if (input.grade !== undefined) {
      updateData.grade = input.grade;
    }
    
    if (input.location !== undefined) {
      updateData.location = input.location;
    }
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date();
    
    // Update the employee record
    const result = await db.update(employeesTable)
      .set(updateData)
      .where(eq(employeesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Employee with ID ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Employee update failed:', error);
    throw error;
  }
};
