
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { trpc } from '@/utils/trpc';
import type { PickupHistory as PickupHistoryType } from '../../../server/src/schema';

export function PickupHistory() {
  const [pickups, setPickups] = useState<PickupHistoryType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [employeeId, setEmployeeId] = useState('');

  const loadPickupHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await trpc.getPickupHistory.query({
        start_date: startDate,
        end_date: endDate,
        employee_id: employeeId.trim() || undefined
      });
      setPickups(result);
    } catch (err) {
      console.error('Failed to load pickup history:', err);
      setError('Failed to load pickup history');
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, employeeId]);

  useEffect(() => {
    loadPickupHistory();
  }, [loadPickupHistory]);

  const exportToExcel = () => {
    // Create CSV content
    const headers = ['Date', 'Employee ID', 'Employee Name', 'Department', 'Grade', 'Location', 'Quantity'];
    const csvContent = [
      headers.join(','),
      ...pickups.map((pickup: PickupHistoryType) => [
        format(pickup.pickup_date, 'yyyy-MM-dd'),
        pickup.employee_id,
        `"${pickup.employee_name}"`,
        `"${pickup.department}"`,
        pickup.grade,
        `"${pickup.location}"`,
        pickup.quantity
      ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `pickup_history_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearFilters = () => {
    setStartDate(undefined);
    setEndDate(undefined);
    setEmployeeId('');
  };

  const totalGallons = pickups.reduce((sum, pickup) => sum + pickup.quantity, 0);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🔍 Filter Pickup History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-2">Start Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !startDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, 'PPP') : 'Pick start date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">End Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !endDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, 'PPP') : 'Pick end date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Employee ID</label>
              <Input
                placeholder="Filter by Employee ID"
                value={employeeId}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmployeeId(e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={clearFilters}
                variant="outline"
                className="text-blue-600 border-blue-600 hover:bg-blue-50"
              >
                🔄 Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary & Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-6">
          <div>
            <p className="text-sm text-gray-500">Total Records</p>
            <p className="text-2xl font-bold text-blue-600">{pickups.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Gallons</p>
            <p className="text-2xl font-bold text-green-600">{totalGallons}</p>
          </div>
        </div>
        <Button
          onClick={exportToExcel}
          disabled={pickups.length === 0}
          className="bg-green-600 hover:bg-green-700"
        >
          📊 Export to Excel
        </Button>
      </div>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Pickup History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center py-8">Loading pickup history...</p>
          ) : error ? (
            <p className="text-center py-8 text-red-600">❌ {error}</p>
          ) : pickups.length === 0 ? (
            <p className="text-center py-8 text-gray-500">No pickup records found for the selected criteria.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Quantity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pickups.map((pickup: PickupHistoryType) => (
                    <TableRow key={pickup.id}>
                      <TableCell>
                        {format(pickup.pickup_date, 'MMM dd, yyyy HH:mm')}
                      </TableCell>
                      <TableCell className="font-mono">{pickup.employee_id}</TableCell>
                      <TableCell className="font-medium">{pickup.employee_name}</TableCell>
                      <TableCell>{pickup.department}</TableCell>
                      <TableCell>
                        <Badge className="bg-blue-100 text-blue-800">{pickup.grade}</Badge>
                      </TableCell>
                      <TableCell>{pickup.location}</TableCell>
                      <TableCell>
                        <Badge className="bg-green-100 text-green-800">
                          {pickup.quantity} gallon{pickup.quantity > 1 ? 's' : ''}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
