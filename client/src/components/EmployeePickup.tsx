
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import type { EmployeeWithQuota } from '../../../server/src/schema';

interface EmployeePickupProps {
  employee: EmployeeWithQuota;
  onPickupComplete: () => void;
}

export function EmployeePickup({ employee, onPickupComplete }: EmployeePickupProps) {
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (quantity > employee.remaining_quota) {
      setError(`Cannot take ${quantity} gallons. Only ${employee.remaining_quota} remaining in quota.`);
      return;
    }

    if (quantity <= 0) {
      setError('Quantity must be greater than 0.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      await trpc.createGallonPickup.mutate({
        employee_id: employee.id,
        quantity: quantity
      });

      setSuccess(true);
      setQuantity(1);
      
      // Call parent callback to refresh employee data
      setTimeout(() => {
        onPickupComplete();
        setSuccess(false);
      }, 2000);

    } catch (err) {
      console.error('Failed to create pickup:', err);
      setError('Failed to process pickup. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canPickup = employee.remaining_quota > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🚰 Pickup Gallons
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!canPickup ? (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertDescription className="text-orange-600">
              ⚠️ No remaining quota for this month. Please wait for next month's quota reset.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handlePickup} className="space-y-4">
            <div>
              <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
                Number of gallons to pickup:
              </label>
              <Input
                id="quantity"
                type="number"
                min="1"
                max={employee.remaining_quota}
                value={quantity}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                  setQuantity(parseInt(e.target.value) || 1)
                }
                className="text-lg text-center"
                disabled={isSubmitting}
              />
              <p className="text-sm text-gray-500 mt-1">
                Maximum: {employee.remaining_quota} gallons
              </p>
            </div>

            <div className="flex gap-2">
              {[1, 2, 3, 5].map((num) => (
                <Button
                  key={num}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuantity(num)}
                  disabled={num > employee.remaining_quota || isSubmitting}
                  className={`${quantity === num ? 'bg-blue-100 border-blue-500 text-blue-700' : 'text-blue-600 border-blue-600 hover:bg-blue-50'}`}
                >
                  {num}
                </Button>
              ))}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || quantity <= 0 || quantity > employee.remaining_quota}
              className="w-full bg-blue-600 hover:bg-blue-700 text-lg py-3"
            >
              {isSubmitting ? 'Processing...' : `📦 Take ${quantity} Gallon${quantity > 1 ? 's' : ''}`}
            </Button>

            {error && (
              <Alert className="border-red-200 bg-red-50">
                <AlertDescription className="text-red-600">
                  ❌ {error}
                </AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="border-green-200 bg-green-50">
                <AlertDescription className="text-green-600">
                  ✅ Successfully picked up {quantity} gallon{quantity > 1 ? 's' : ''}! Quota updated.
                </AlertDescription>
              </Alert>
            )}
          </form>
        )}
      </CardContent>
    </Card>
  );
}
