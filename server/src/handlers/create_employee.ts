
import { db } from '../db';
import { employeesTable } from '../db/schema';
import { type CreateEmployeeInput, type Employee } from '../schema';

export const createEmployee = async (input: CreateEmployeeInput): Promise<Employee> => {
  try {
    // Insert employee record
    const result = await db.insert(employeesTable)
      .values({
        id: input.id,
        name: input.name,
        department: input.department,
        grade: input.grade,
        location: input.location
      })
      .returning()
      .execute();

    // Return the created employee
    const employee = result[0];
    return {
      ...employee,
      created_at: employee.created_at,
      updated_at: employee.updated_at
    };
  } catch (error) {
    console.error('Employee creation failed:', error);
    throw error;
  }
};
