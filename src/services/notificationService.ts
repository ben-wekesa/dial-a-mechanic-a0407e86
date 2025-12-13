import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';

// Notification types from database enum
type NotificationType = Database['public']['Enums']['notification_type'];

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Json;
}

// Create a single notification
export const createNotification = async ({
  userId,
  type,
  title,
  message,
  data = {},
}: CreateNotificationParams): Promise<boolean> => {
  const { error } = await supabase.from('notifications').insert({
    user_id: userId,
    type,
    title,
    message,
    data,
  } as Database['public']['Tables']['notifications']['Insert']);

  if (error) {
    console.error('Error creating notification:', error);
    return false;
  }

  return true;
};

// Create notifications for multiple users
export const createBulkNotifications = async (
  notifications: CreateNotificationParams[]
): Promise<boolean> => {
  const insertData = notifications.map((n) => ({
    user_id: n.userId,
    type: n.type,
    title: n.title,
    message: n.message,
    data: n.data || {},
  } as Database['public']['Tables']['notifications']['Insert']));

  const { error } = await supabase.from('notifications').insert(insertData);

  if (error) {
    console.error('Error creating bulk notifications:', error);
    return false;
  }

  return true;
};

// Get admin user IDs
export const getAdminUserIds = async (): Promise<string[]> => {
  const { data, error } = await supabase
    .from('user_roles')
    .select('user_id')
    .eq('role', 'admin');

  if (error) {
    console.error('Error fetching admin users:', error);
    return [];
  }

  return data?.map((r) => r.user_id) || [];
};

// Get mechanic user ID from mechanic record
export const getMechanicUserId = async (mechanicId: string): Promise<string | null> => {
  const { data, error } = await supabase
    .from('mechanics')
    .select('user_id')
    .eq('id', mechanicId)
    .single();

  if (error) {
    console.error('Error fetching mechanic user:', error);
    return null;
  }

  return data?.user_id || null;
};

// Notify when a new order is created
export const notifyOrderCreated = async (clientId: string, orderId: string, serviceType: string) => {
  await createNotification({
    userId: clientId,
    type: 'order_created',
    title: 'Order Placed Successfully',
    message: `Your ${serviceType} request has been received. We'll assign a mechanic shortly.`,
    data: { orderId } as Json,
  });

  const adminIds = await getAdminUserIds();
  if (adminIds.length > 0) {
    await createBulkNotifications(
      adminIds.map((adminId) => ({
        userId: adminId,
        type: 'order_created' as NotificationType,
        title: 'New Order Received',
        message: `A new ${serviceType} request has been submitted.`,
        data: { orderId } as Json,
      }))
    );
  }
};

// Notify when a mechanic is assigned
export const notifyMechanicAssigned = async (clientId: string, mechanicId: string, orderId: string, mechanicName: string) => {
  await createNotification({
    userId: clientId,
    type: 'order_assigned',
    title: 'Mechanic Assigned',
    message: `${mechanicName} has been assigned to your service request.`,
    data: { orderId, mechanicId } as Json,
  });

  const mechanicUserId = await getMechanicUserId(mechanicId);
  if (mechanicUserId) {
    await createNotification({
      userId: mechanicUserId,
      type: 'mechanic_assigned',
      title: 'New Job Assigned',
      message: 'You have been assigned a new service request.',
      data: { orderId } as Json,
    });
  }
};

// Notify when a job is started
export const notifyJobStarted = async (clientId: string, orderId: string, mechanicName: string) => {
  await createNotification({
    userId: clientId,
    type: 'order_started',
    title: 'Mechanic En Route',
    message: `${mechanicName} is on the way to your location.`,
    data: { orderId } as Json,
  });
};

// Notify when a job is completed
export const notifyJobCompleted = async (clientId: string, mechanicId: string, orderId: string, finalCost?: number) => {
  await createNotification({
    userId: clientId,
    type: 'order_completed',
    title: 'Service Completed',
    message: finalCost ? `Service completed. Total: KES ${finalCost.toLocaleString()}` : 'Service completed!',
    data: { orderId, finalCost } as Json,
  });

  const adminIds = await getAdminUserIds();
  if (adminIds.length > 0) {
    await createBulkNotifications(
      adminIds.map((adminId) => ({
        userId: adminId,
        type: 'order_completed' as NotificationType,
        title: 'Order Completed',
        message: 'A service request has been completed.',
        data: { orderId, mechanicId } as Json,
      }))
    );
  }
};

// Notify when an order is cancelled
export const notifyOrderCancelled = async (clientId: string, mechanicId: string | null, orderId: string, reason?: string) => {
  await createNotification({
    userId: clientId,
    type: 'order_cancelled',
    title: 'Order Cancelled',
    message: reason || 'Your service request has been cancelled.',
    data: { orderId } as Json,
  });

  if (mechanicId) {
    const mechanicUserId = await getMechanicUserId(mechanicId);
    if (mechanicUserId) {
      await createNotification({
        userId: mechanicUserId,
        type: 'order_cancelled',
        title: 'Job Cancelled',
        message: 'An assigned job has been cancelled.',
        data: { orderId } as Json,
      });
    }
  }
};
