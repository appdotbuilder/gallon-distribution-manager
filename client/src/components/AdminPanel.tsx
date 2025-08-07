
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { trpc } from '@/utils/trpc';
import { AdminLogin } from '@/components/AdminLogin';
import { PickupHistory } from '@/components/PickupHistory';
import type { Employee, CreateEmployeeInput, UpdateEmployeeInput, EmployeeGrade } from '../../../server/src/schema';

const gradeOptions: EmployeeGrade[] = ['G7', 'G8', 'G9', 'G10', 'G11', 'G12', 'G13'];

export function AdminPanel() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const [createForm, setCreateForm] = useState<CreateEmployeeInput>({
    id: '',
    name: '',
    department: '',
    grade: 'G7',
    location: ''
  });

  const [editForm, setEditForm] = useState<UpdateEmployeeInput>({
    id: '',
    name: '',
    department: '',
    grade: 'G7',
    location: ''
  });

  const loadEmployees = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await trpc.getAllEmployees.query();
      setEmployees(result);
    } catch (err) {
      console.error('Failed to load employees:', err);
      setError('Failed to load employees');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadEmployees();
    }
  }, [isAuthenticated, loadEmployees]);

  const resetMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    
    try {
      await trpc.createEmployee.mutate(createForm);
      setSuccess('Employee created successfully!');
      setCreateForm({
        id: '',
        name: '',
        department: '',
        grade: 'G7',
        location: ''
      });
      setIsCreateDialogOpen(false);
      loadEmployees();
    } catch (err) {
      console.error('Failed to create employee:', err);
      setError('Failed to create employee. Employee ID might already exist.');
    }
  };

  const handleEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    
    try {
      await trpc.updateEmployee.mutate(editForm);
      setSuccess('Employee updated successfully!');
      setIsEditDialogOpen(false);
      loadEmployees();
    } catch (err) {
      console.error('Failed to update employee:', err);
      setError('Failed to update employee');
    }
  };

  const handleDeleteEmployee = async (employeeId: string, employeeName: string) => {
    if (!window.confirm(`Are you sure you want to delete employee "${employeeName}"? This action cannot be undone.`)) {
      return;
    }
    
    resetMessages();
    
    try {
      await trpc.deleteEmployee.mutate({ employee_id: employeeId });
      setSuccess('Employee deleted successfully!');
      loadEmployees();
    } catch (err) {
      console.error('Failed to delete employee:', err);
      setError('Failed to delete employee');
    }
  };

  const openEditDialog = (employee: Employee) => {
    setEditForm({
      id: employee.id,
      name: employee.name,
      department: employee.department,
      grade: employee.grade,
      location: employee.location
    });
    setIsEditDialogOpen(true);
  };

  if (!isAuthenticated) {
    return <AdminLogin onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">👨‍💼 Admin Panel</h2>
          <p className="text-gray-600">Manage employees and view pickup history</p>
        </div>
        <Button
          onClick={() => setIsAuthenticated(false)}
          variant="outline"
          className="text-red-600 border-red-600 hover:bg-red-50"
        >
          🚪 Logout
        </Button>
      </div>

      <Tabs defaultValue="employees" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="employees">👥 Employee Management</TabsTrigger>
          <TabsTrigger value="history">📊 Pickup History</TabsTrigger>
        </TabsList>

        <TabsContent value="employees" className="space-y-6">
          {/* Messages */}
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-red-600">❌ {error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="border-green-200 bg-green-50">
              <AlertDescription className="text-green-600">✅ {success}</AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Employee List</h3>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  ➕ Add New Employee
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Employee</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateEmployee} className="space-y-4">
                  <Input
                    placeholder="Employee ID"
                    value={createForm.id}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setCreateForm((prev: CreateEmployeeInput) => ({ ...prev, id: e.target.value }))
                    }
                    required
                  />
                  <Input
                    placeholder="Full Name"
                    value={createForm.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setCreateForm((prev: CreateEmployeeInput) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                  <Input
                    placeholder="Department"
                    value={createForm.department}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setCreateForm((prev: CreateEmployeeInput) => ({ ...prev, department: e.target.value }))
                    }
                    required
                  />
                  <Select
                    value={createForm.grade}
                    onValueChange={(value: EmployeeGrade) =>
                      setCreateForm((prev: CreateEmployeeInput) => ({ ...prev, grade: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {gradeOptions.map((grade) => (
                        <SelectItem key={grade} value={grade}>
                          {grade}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Location"
                    value={createForm.location}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setCreateForm((prev: CreateEmployeeInput) => ({ ...prev, location: e.target.value }))
                    }
                    required
                  />
                  <DialogFooter>
                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                      Create Employee
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Employee Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Employees ({employees.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-center py-8">Loading employees...</p>
              ) : employees.length === 0 ? (
                <p className="text-center py-8 text-gray-500">No employees found. Add one to get started!</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employees.map((employee: Employee) => (
                      <TableRow key={employee.id}>
                        <TableCell className="font-mono">{employee.id}</TableCell>
                        <TableCell className="font-medium">{employee.name}</TableCell>
                        <TableCell>{employee.department}</TableCell>
                        <TableCell>
                          <Badge className="bg-blue-100 text-blue-800">{employee.grade}</Badge>
                        </TableCell>
                        <TableCell>{employee.location}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(employee)}
                              className="text-blue-600 border-blue-600 hover:bg-blue-50"
                            >
                              ✏️ Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteEmployee(employee.id, employee.name)}
                              className="text-red-600 border-red-600 hover:bg-red-50"
                            >
                              🗑️ Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Edit Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Employee</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleEditEmployee} className="space-y-4">
                <Input
                  placeholder="Full Name"
                  value={editForm.name || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setEditForm((prev: UpdateEmployeeInput) => ({ ...prev, name: e.target.value }))
                  }
                />
                <Input
                  placeholder="Department"
                  value={editForm.department || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setEditForm((prev: UpdateEmployeeInput) => ({ ...prev, department: e.target.value }))
                  }
                />
                <Select
                  value={editForm.grade || 'G7'}
                  onValueChange={(value: EmployeeGrade) =>
                    setEditForm((prev: UpdateEmployeeInput) => ({ ...prev, grade: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {gradeOptions.map((grade) => (
                      <SelectItem key={grade} value={grade}>
                        {grade}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Location"
                  value={editForm.location || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setEditForm((prev: UpdateEmployeeInput) => ({ ...prev, location: e.target.value }))
                  }
                />
                <DialogFooter>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    Update Employee
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="history">
          <PickupHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
}
