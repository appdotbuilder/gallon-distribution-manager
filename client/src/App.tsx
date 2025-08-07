
import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import { AdminPanel } from '@/components/AdminPanel';
import { EmployeePickup } from '@/components/EmployeePickup';
import type { EmployeeWithQuota } from '../../server/src/schema';

type View = 'scanner' | 'admin';

function App() {
  const [currentView, setCurrentView] = useState<View>('scanner');
  const [employeeId, setEmployeeId] = useState('');
  const [employee, setEmployee] = useState<EmployeeWithQuota | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchEmployee = useCallback(async (id: string) => {
    if (!id.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await trpc.getEmployeeWithQuota.query({ employee_id: id.trim() });
      if (result) {
        setEmployee(result);
      } else {
        setError('Employee not found');
        setEmployee(null);
      }
    } catch (err) {
      console.error('Failed to find employee:', err);
      setError('Failed to find employee. Please check the ID and try again.');
      setEmployee(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    await searchEmployee(employeeId);
  };

  const handlePickupComplete = useCallback(() => {
    // Refresh employee data after successful pickup
    if (employee) {
      searchEmployee(employee.id);
    }
  }, [employee, searchEmployee]);

  const resetForm = () => {
    setEmployeeId('');
    setEmployee(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-white flex">
      {/* Sidebar */}
      <div className="w-64 bg-blue-50 border-r border-blue-200 p-6">
        <div className="mb-8">
          <h1 className="text-xl font-bold text-blue-800">PT Tirta Investama</h1>
          <p className="text-sm text-blue-600">Water Gallon Distribution</p>
        </div>
        
        <nav className="space-y-3">
          <Button
            variant={currentView === 'scanner' ? 'default' : 'outline'}
            className={`w-full justify-start ${currentView === 'scanner' ? 'bg-blue-600 hover:bg-blue-700' : 'text-blue-600 border-blue-600 hover:bg-blue-50'}`}
            onClick={() => setCurrentView('scanner')}
          >
            📱 Scan Barcode
          </Button>
          <Button
            variant={currentView === 'admin' ? 'default' : 'outline'}
            className={`w-full justify-start ${currentView === 'admin' ? 'bg-blue-600 hover:bg-blue-700' : 'text-blue-600 border-blue-600 hover:bg-blue-50'}`}
            onClick={() => setCurrentView('admin')}
          >
            👨‍💼 Admin
          </Button>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8">
        {currentView === 'scanner' && (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">🚰 Water Gallon Pickup</h2>
              <p className="text-gray-600">Scan your employee ID barcode or enter it manually</p>
            </div>

            {/* ID Input Form */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🆔 Employee Identification
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleScan} className="space-y-4">
                  <div>
                    <Input
                      placeholder="Enter Employee ID or scan barcode"
                      value={employeeId}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmployeeId(e.target.value)}
                      className="text-lg py-3"
                      disabled={isLoading}
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button 
                      type="submit" 
                      disabled={isLoading || !employeeId.trim()}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isLoading ? 'Searching...' : '🔍 Search Employee'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                      className="text-blue-600 border-blue-600 hover:bg-blue-50"
                    >
                      🔄 Reset
                    </Button>
                  </div>
                </form>

                {error && (
                  <Alert className="mt-4 border-red-200 bg-red-50">
                    <AlertDescription className="text-red-600">
                      ❌ {error}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Employee Details & Pickup */}
            {employee && (
              <div className="space-y-6">
                {/* Employee Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      👤 Employee Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Name</p>
                        <p className="font-semibold text-lg">{employee.name}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Employee ID</p>
                        <p className="font-semibold">{employee.id}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Department</p>
                        <p className="font-semibold">{employee.department}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Grade</p>
                        <Badge className="bg-blue-100 text-blue-800">{employee.grade}</Badge>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Location</p>
                        <p className="font-semibold">{employee.location}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quota Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      📊 Monthly Quota Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-600">{employee.monthly_quota}</p>
                        <p className="text-sm text-gray-500">Monthly Quota</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-orange-600">{employee.current_month_used}</p>
                        <p className="text-sm text-gray-500">Used This Month</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">{employee.remaining_quota}</p>
                        <p className="text-sm text-gray-500">Remaining</p>
                      </div>
                    </div>
                    
                    <Separator className="my-4" />
                    
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className="bg-blue-600 h-3 rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${(employee.current_month_used / employee.monthly_quota) * 100}%` 
                        }}
                      ></div>
                    </div>
                    <p className="text-center text-sm text-gray-500 mt-2">
                      {Math.round((employee.current_month_used / employee.monthly_quota) * 100)}% quota used
                    </p>
                  </CardContent>
                </Card>

                {/* Pickup Component */}
                <EmployeePickup 
                  employee={employee} 
                  onPickupComplete={handlePickupComplete}
                />
              </div>
            )}
          </div>
        )}

        {currentView === 'admin' && <AdminPanel />}
      </div>
    </div>
  );
}

export default App;
