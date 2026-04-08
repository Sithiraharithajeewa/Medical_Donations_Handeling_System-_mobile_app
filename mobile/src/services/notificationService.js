import { donorService } from './donor.service';

export const notificationService = {
  getDonorNotifications: () => donorService.getNotifications(),
  markDonorNotificationRead: (notificationId) =>
    donorService.markNotificationRead(notificationId),
};
