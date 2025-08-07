
import { db } from '../db';
import { employeesTable, gallonPickupsTable } from '../db/schema';
import { type EmployeeGrade } from '../schema';
import { eq, and, sql } from 'drizzle-orm';

interface QuotaSummary {
    grade: EmployeeGrade;
    monthly_quota: number;
    total_employees: number;
    total_used_this_month: number;
    total_remaining: number;
}

export async function getQuotaSummary(): Promise<QuotaSummary[]> {
    const gradeQuotas: Record<EmployeeGrade, number> = {
        'G7': 24, 'G8': 24, 'G9': 12, 'G10': 10, 'G11': 7, 'G12': 7, 'G13': 7
    };

    try {
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth() + 1; // getMonth() returns 0-11
        const currentYear = currentDate.getFullYear();

        // Get employee counts by grade
        const employeeCounts = await db.select({
            grade: employeesTable.grade,
            count: sql<number>`count(*)`.as('count')
        })
        .from(employeesTable)
        .groupBy(employeesTable.grade)
        .execute();

        // Get current month usage by grade
        const usageByGrade = await db.select({
            grade: employeesTable.grade,
            total_used: sql<number>`coalesce(sum(${gallonPickupsTable.quantity}), 0)`.as('total_used')
        })
        .from(employeesTable)
        .leftJoin(
            gallonPickupsTable,
            and(
                eq(employeesTable.id, gallonPickupsTable.employee_id),
                eq(gallonPickupsTable.month, currentMonth),
                eq(gallonPickupsTable.year, currentYear)
            )
        )
        .groupBy(employeesTable.grade)
        .execute();

        // Create lookup maps for efficient access
        const employeeCountMap = new Map<EmployeeGrade, number>();
        employeeCounts.forEach(row => {
            employeeCountMap.set(row.grade, Number(row.count));
        });

        const usageMap = new Map<EmployeeGrade, number>();
        usageByGrade.forEach(row => {
            usageMap.set(row.grade, Number(row.total_used));
        });

        // Build summary for all grades
        const summary: QuotaSummary[] = [];
        
        for (const [grade, monthlyQuota] of Object.entries(gradeQuotas) as [EmployeeGrade, number][]) {
            const totalEmployees = employeeCountMap.get(grade) || 0;
            const totalUsedThisMonth = usageMap.get(grade) || 0;
            const totalQuotaForGrade = totalEmployees * monthlyQuota;
            const totalRemaining = Math.max(0, totalQuotaForGrade - totalUsedThisMonth);

            summary.push({
                grade,
                monthly_quota: monthlyQuota,
                total_employees: totalEmployees,
                total_used_this_month: totalUsedThisMonth,
                total_remaining: totalRemaining
            });
        }

        // Sort by grade for consistent ordering
        return summary.sort((a, b) => a.grade.localeCompare(b.grade));

    } catch (error) {
        console.error('Quota summary retrieval failed:', error);
        throw error;
    }
}
