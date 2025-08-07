
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type GetEmployeeByIdInput, type EmployeeWithQuota } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getEmployeeWithQuota(input: GetEmployeeByIdInput): Promise<EmployeeWithQuota | null> {
  try {
    // Grade quota mapping
    const gradeQuotas: Record<string, number> = {
      'G7': 24, 'G8': 24, 'G9': 12, 'G10': 10, 'G11': 7, 'G12': 7, 'G13': 7
    };

    // First, get the employee
    const employees = await db.select()
      .from(employeesTable)
      .where(eq(employeesTable.id, input.employee_id))
      .execute();

    if (employees.length === 0) {
      return null;
    }

    const employee = employees[0];
    const monthlyQuota = gradeQuotas[employee.grade];

    // Get current month and year
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // getMonth() returns 0-11, we need 1-12
    const currentYear = now.getFullYear();

    // Calculate current month usage
    const pickups = await db.select()
      .from(gallonPickupsTable)
      .where(
        and(
          eq(gallonPickupsTable.employee_id, input.employee_id),
          eq(gallonPickupsTable.month, currentMonth),
          eq(gallonPickupsTable.year, currentYear)
        )
      )
      .execute();

    const currentMonthUsed = pickups.reduce((total, pickup) => total + pickup.quantity, 0);
    const remainingQuota = Math.max(0, monthlyQuota - currentMonthUsed);

    return {
      id: employee.id,
      name: employee.name,
      department: employee.department,
      grade: employee.grade,
      location: employee.location,
      monthly_quota: monthlyQuota,
      current_month_used: currentMonthUsed,
      remaining_quota: remainingQuota,
      created_at: employee.created_at,
      updated_at: employee.updated_at
    };
  } catch (error) {
    console.error('Get employee with quota failed:', error);
    throw error;
  }
}
